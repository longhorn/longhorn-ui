import queryString from 'query-string'
import { routerRedux } from 'dva/router'
import { navigateWithoutQuery } from './dataDependency'

/**
 * Search query of the list pages, e.g. `status:healthy,degraded -node:node-1 my-volume`
 * - terms are separated by spaces, and an item has to match all of them
 * - commas separate alternative values
 * - a leading "-" excludes the matching items
 * - a term without a qualifier matches the name
 *
 * Each page describes its list with a definition:
 * {
 *   noun,                   // what the list contains, e.g. 'volumes'
 *   name: { get, legacy },  // what a plain term matches
 *   qualifiers: [{
 *     key, name,
 *     get(item, context),   // text or texts of the item
 *     values,               // the accepted values, matched exactly. Without it, a part of the text is enough
 *     legacy,               // { field, param, values } of the former single-field filter, to keep old links working
 *   }],
 * }
 */

const textsOf = (qualifier, item, context) => [].concat(qualifier.get(item, context))
  .filter(text => text !== undefined && text !== null && text !== '')
  .map(String)

const matches = (qualifier, item, value, context) => {
  const texts = textsOf(qualifier, item, context).map(text => text.toLowerCase())
  return qualifier.values ? texts.includes(value) : texts.some(text => text.includes(value))
}

/** Split a term into its parts. The qualifier is undefined for a plain name. */
export function parseTerm({ qualifiers }, term) {
  const negated = term.startsWith('-')
  const body = negated ? term.slice(1) : term
  const index = body.indexOf(':')
  const qualifier = index > 0 ? qualifiers.find(item => item.key === body.slice(0, index).toLowerCase()) : undefined
  return { negated, qualifier, value: qualifier ? body.slice(index + 1) : body }
}

// The start of a value is enough, so results do not disappear while typing
const resolveValues = (qualifier, value) => {
  if (!qualifier.values) return [value]
  return qualifier.values.includes(value) ? [value] : qualifier.values.filter(item => item.startsWith(value))
}

export function filterItems(definition, items, query, context) {
  const tests = query.split(/\s+/).map(term => parseTerm(definition, term)).map(({ negated, qualifier = definition.name, value }) => {
    const parts = value.toLowerCase().split(',').filter(Boolean)
    if (parts.length === 0) return null // still being typed
    const values = parts.flatMap(part => resolveValues(qualifier, part))
    return item => values.some(accepted => matches(qualifier, item, accepted, context)) !== negated
  }).filter(Boolean)

  return (items || []).filter(item => tests.every(test => test(item)))
}

// Distinct texts of the items. A text with a separator cannot be written as one value.
const collectValues = (qualifier, items) => Array.from(new Set((items || []).flatMap(item => textsOf(qualifier, item))))
  .filter(text => !/[\s,]/.test(text))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))

/** Suggestions for the term at the caret, and the range of the query they replace */
export function getSuggestions(definition, items, query, caret, limit = 50) {
  const start = query.slice(0, caret).search(/\S*$/)
  const end = caret + query.slice(caret).search(/\s|$/)
  const { negated, qualifier, value } = parseTerm(definition, query.slice(start, end))

  if (qualifier) {
    const chosen = value.toLowerCase().split(',')
    const typed = chosen.pop()
    const values = (qualifier.values || collectValues(qualifier, items))
      .filter(item => item.toLowerCase().includes(typed) && !chosen.includes(item.toLowerCase()))
    return {
      start: end - typed.length,
      end,
      options: values.length === 1 && values[0].toLowerCase() === typed ? [] : values.slice(0, limit).map(item => ({ key: item, label: item, text: `${item} ` })),
    }
  }

  const typed = value.toLowerCase()
  const names = typed ? collectValues(definition.name, items).filter(item => item.toLowerCase().includes(typed) && item !== value) : []
  return {
    start: start + (negated ? 1 : 0),
    end,
    options: [
      ...definition.qualifiers.filter(item => item.key.includes(typed) || item.name.toLowerCase().includes(typed))
        .map(({ key, name }) => ({ key: `${key}:`, label: name, hint: `${key}:`, text: `${key}:` })),
      ...names.slice(0, limit).map(item => ({ key: `name-${item}`, label: item, text: `${item} ` })),
    ],
  }
}

/** Read the query from the URL, including links made for the former single-field filter */
export function parseSearch(definition, search, param = 'q') {
  const params = queryString.parse(search || '')
  if (typeof params[param] === 'string') return params[param]
  if (param !== 'q') return ''
  const { name, qualifiers } = definition
  const qualifier = [name, ...qualifiers].find(item => item.legacy && item.legacy.field === params.field)
  if (!qualifier) return ''
  const { param: valueParam = 'value', values = {} } = qualifier.legacy
  const value = params[valueParam]
  if (!value) return ''
  return qualifier === name ? value : `${qualifier.key}:${values[value] || value}`
}

/** Put the query in the URL. The query of another list on the same page is kept. */
export function updateSearch(search, query, param = 'q') {
  const params = Object.entries(queryString.parse(search || '')).filter(([key]) => key !== param && /^(.+-)?q$/.test(key))
  return queryString.stringify({ ...Object.fromEntries(params), ...(query.trim() ? { [param]: query.trim() } : {}) })
}

/**
 * Filter a list by the query in the URL
 * @param param query parameter, for pages with more than one list: 'q' or '<name>-q'
 * @param context passed to the get function of the qualifiers
 * @param clearSelection called when the query changes, so that bulk actions never include rows that got hidden
 * @returns the matching items, and the props of the SearchBar
 */
export function searchList(definition, items, { location, dispatch, param = 'q', context, clearSelection = f => f }) {
  const query = parseSearch(definition, location.search, param)
  const results = filterItems(definition, items, query, context)
  return {
    results,
    searchBarProps: {
      definition,
      items: items || [],
      query,
      count: results.length,
      onSearch(value, { replace = false } = {}) {
        const { pathname, hash, search } = location
        const navigate = replace ? routerRedux.replace : routerRedux.push
        // The list is filtered here, so the data does not have to be loaded again while typing
        navigateWithoutQuery(() => dispatch(navigate({ pathname, hash, search: updateSearch(search, value, param) })))
        clearSelection()
      },
    },
  }
}
