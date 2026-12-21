import React, { useEffect, useRef, useState } from 'react'
import PropTypes from 'prop-types'
import { Icon } from 'antd'
import { getSuggestions, parseTerm } from '../../utils/search'
import style from './SearchBar.less'

const SEARCH_DELAY = 300
const MIN_LIST_HEIGHT = 120
const MAX_LIST_HEIGHT = 480
const PAGE_BOTTOM = 72 // footer and margin, the page content clips what goes below it

// Drawn behind the transparent text of the input, so the characters have to stay the same
const highlight = (definition, query) => query.split(/(\s+)/).map((term, i) => {
  const { qualifier, value } = parseTerm(definition, term)
  if (!qualifier || !value) return <span key={i}>{term}</span>
  return <span key={i}>{term.slice(0, term.length - value.length)}<span className={style.value}>{value}</span></span>
})

/** Toolbar with a search bar on the right of the children. See utils/search for the definition of the list. */
function SearchBar({ definition, items, query, count, onSearch, children }) {
  const [text, setText] = useState(query)
  const [caret, setCaret] = useState(query.length)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const inputRef = useRef(null)
  const highlightRef = useRef(null)
  const listRef = useRef(null)
  const timer = useRef(null)
  const nextCaret = useRef(null)
  const onSearchRef = useRef(onSearch)
  onSearchRef.current = onSearch

  const { start, end, options } = open ? getSuggestions(definition, items, text, caret) : { options: [] }
  const showList = options.length > 0
  const label = `Search or filter ${definition.noun}`
  const listId = `${definition.noun.replace(/ /g, '-')}-suggestions`

  useEffect(() => () => clearTimeout(timer.current), [])

  // Follow changes made elsewhere, e.g. the browser back button, but keep what is being typed
  useEffect(() => {
    if (!timer.current) setText(current => (current.trim() === query.trim() ? current : query))
  }, [query])

  const syncScroll = () => {
    if (highlightRef.current) highlightRef.current.scrollLeft = inputRef.current.scrollLeft
  }

  useEffect(() => {
    if (nextCaret.current !== null) {
      inputRef.current.setSelectionRange(nextCaret.current, nextCaret.current)
      nextCaret.current = null
    }
    syncScroll()
  }, [text])

  useEffect(() => {
    const node = listRef.current && listRef.current.children[active]
    if (node) node.scrollIntoView({ block: 'nearest' })
  }, [active])

  const search = (value, navigation) => {
    clearTimeout(timer.current)
    timer.current = null
    if (value.trim() !== query.trim()) onSearchRef.current(value, navigation)
  }

  const update = (value, position, delay) => {
    setText(value)
    setCaret(position)
    setActive(-1)
    setOpen(true)
    clearTimeout(timer.current)
    if (delay) {
      timer.current = setTimeout(() => search(value, { replace: true }), SEARCH_DELAY)
    } else {
      search(value)
    }
  }

  const pick = (item) => {
    const rest = text.slice(end)
    // Do not add a second space in front of the next term
    const inserted = item.text.endsWith(' ') && rest.startsWith(' ') ? item.text.trimEnd() : item.text
    const position = start + inserted.length + (inserted === item.text ? 0 : 1)
    nextCaret.current = position
    update(text.slice(0, start) + inserted + rest, position, item.text.endsWith(':'))
  }

  const onKeyDown = (e) => {
    if (e.nativeEvent.isComposing) return
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !open) {
      e.preventDefault()
      setOpen(true)
      setActive(0)
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && showList) {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((Math.max(active, step > 0 ? -1 : 0) + step + options.length) % options.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (options[active]) {
        pick(options[active])
      } else {
        setOpen(false)
        search(text)
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const onSelect = (e) => {
    if (e.target.selectionStart === caret) return
    setCaret(e.target.selectionStart)
    setActive(-1)
  }

  const onBlur = () => {
    setOpen(false)
    // Do not let a delayed search follow the user to another tab
    if (timer.current) search(text, { replace: true })
  }

  const getListHeight = () => {
    const available = window.innerHeight - inputRef.current.getBoundingClientRect().bottom - PAGE_BOTTOM
    return Math.max(MIN_LIST_HEIGHT, Math.min(MAX_LIST_HEIGHT, available))
  }

  const searchBar = (
    <div className={style.searchBar}>
      <Icon type="search" className={style.searchIcon} />
      <div className={style.field}>
        <div ref={highlightRef} className={style.highlight} aria-hidden="true">{highlight(definition, text)}</div>
        <input
          ref={inputRef}
          value={text}
          placeholder={label}
          aria-label={label}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          onChange={e => update(e.target.value, e.target.selectionStart, true)}
          onSelect={onSelect}
          onScroll={syncScroll}
          onKeyDown={onKeyDown}
          onClick={() => setOpen(true)}
          onBlur={onBlur}
        />
      </div>
      {text && <span className={style.count} title={`Matching ${definition.noun}`}>{count}</span>}
      {text && (
        <button
          type="button"
          className={style.clear}
          aria-label="Clear"
          onMouseDown={e => e.preventDefault()}
          onClick={() => {
            update('', 0)
            inputRef.current.focus()
          }}
        >
          <Icon type="close-circle" theme="filled" />
        </button>
      )}
      {showList && (
        <ul ref={listRef} id={listId} className={style.suggestions} style={{ maxHeight: getListHeight() }} role="listbox">
          {options.map((item, i) => (
            // The keyboard is handled by the input, which keeps the focus
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events
            <li
              key={item.key}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className={i === active ? style.active : ''}
              onMouseDown={e => e.preventDefault()}
              onClick={() => pick(item)}
            >
              <span className={style.label}>{item.label}</span>
              {item.hint && <span className={style.hint}>{item.hint}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )

  return (
    <div className={style.toolbar}>
      {children && <div className={style.actions}>{children}</div>}
      {searchBar}
    </div>
  )
}

SearchBar.propTypes = {
  definition: PropTypes.object.isRequired,
  items: PropTypes.array.isRequired,
  query: PropTypes.string.isRequired,
  count: PropTypes.number.isRequired,
  onSearch: PropTypes.func.isRequired,
  children: PropTypes.node,
}

export default SearchBar
