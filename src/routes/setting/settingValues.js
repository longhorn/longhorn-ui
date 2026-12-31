const ENGINE_NAMES = { v1: 'V1', v2: 'V2', local: 'Local' }

export const getEngineName = engine => ENGINE_NAMES[engine] || engine

// The key of one input. A data engine specific setting has one input for each data engine.
export const getFieldKey = (setting, engine) => (engine ? `${setting.name}|${engine}` : setting.name)

// V1, V2, Local, and then any engine that this page does not know.
const byEngine = (a, b) => {
  const [indexA, indexB] = [a, b].map(engine => (engine in ENGINE_NAMES ? Object.keys(ENGINE_NAMES).indexOf(engine) : Infinity))
  return indexA === indexB ? 0 : indexA - indexB
}

// The data engine to value object of a JSON string. Undefined for any other string, such as a plain value.
const parseEngineValues = (value) => {
  try {
    const parsed = JSON.parse(value)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : undefined
  } catch {
    return undefined
  }
}

// The spellings of a bool that the manager accepts, which are those of strconv.ParseBool in Go.
const BOOL_SPELLINGS = { true: ['1', 't', 'T', 'TRUE', 'true', 'True'], false: ['0', 'f', 'F', 'FALSE', 'false', 'False'] }

// A bool value as 'true' or 'false'. A value that is no bool stays as it is, so that the page shows it
// and does not take it for false.
const toFieldValue = ({ definition }, value) => {
  const text = String(value ?? '')
  if (definition.type !== 'bool') {
    return text
  }
  return Object.keys(BOOL_SPELLINGS).find(bool => BOOL_SPELLINGS[bool].includes(text.trim())) ?? text
}

const toFields = (setting, value) => {
  const { definition } = setting
  const single = { '': toFieldValue(setting, value) }
  if (!definition.dataEngineSpecific) {
    return single
  }
  const defaults = parseEngineValues(definition.default) || {}
  // A plain value applies to every data engine that the setting supports.
  const saved = parseEngineValues(value || definition.default)
    || Object.keys(defaults).reduce((acc, engine) => ({ ...acc, [engine]: value }), {})
  // A saved value can lack a data engine, such as local when it was saved before that data engine existed.
  // The manager then uses the default of that data engine, so the page shows it as well.
  const values = { ...defaults, ...saved }
  const engines = Object.keys(values).sort(byEngine)
  // The manager requires a JSON default for these settings. Without one the data engines are unknown,
  // so one input for the plain value keeps the setting editable.
  if (engines.length === 0) {
    return single
  }
  return engines.reduce((acc, engine) => ({ ...acc, [engine]: toFieldValue(setting, values[engine]) }), {})
}

// Both return an object of data engine to value. The key is '' for a setting that is not data engine specific.
export const getSavedValues = setting => toFields(setting, setting.value ?? setting.definition.default)
export const getDefaultValues = setting => toFields(setting, setting.definition.default)

export const getCurrentValues = (setting, drafts) => {
  const values = getSavedValues(setting)
  Object.keys(values).forEach((engine) => {
    values[engine] = drafts[getFieldKey(setting, engine)] ?? values[engine]
  })
  return values
}

export const getChangedEngines = (setting, drafts) => {
  const saved = getSavedValues(setting)
  return Object.keys(saved).filter((engine) => {
    const draft = drafts[getFieldKey(setting, engine)]
    return draft !== undefined && draft !== saved[engine]
  })
}

export const isChanged = (setting, drafts) => getChangedEngines(setting, drafts).length > 0

// Whether the setting differs from its default: its saved value, or with `drafts` the value on the page.
// Longhorn fills in the "system info" settings, so they have no meaningful default.
export const isCustomized = (setting, drafts = {}) => {
  if (setting.definition.readOnly || setting.definition.category === 'system info') {
    return false
  }
  const values = getCurrentValues(setting, drafts)
  const defaults = getDefaultValues(setting)
  return Object.keys(values).some(engine => defaults[engine] !== undefined && values[engine] !== defaults[engine])
}

export const formatValue = (setting, value) => {
  // Not Enabled and Disabled, because they read wrong for a setting such as Disable Snapshot Purge.
  if (setting.definition.type === 'bool' && ['true', 'false'].includes(value)) {
    return value === 'true' ? 'True' : 'False'
  }
  return value === '' ? 'Not set' : value
}

export const formatValues = (setting, values, engines = Object.keys(values)) => engines
  .map(engine => `${engine ? `${getEngineName(engine)}: ` : ''}${formatValue(setting, values[engine] ?? '')}`)
  .join(', ')

export const getValueError = ({ definition }, value) => {
  if (value === '') {
    return definition.required ? 'Enter a value.' : ''
  }
  const isInt = definition.type === 'int'
  if (!isInt && definition.type !== 'float') {
    return ''
  }
  const { minimum, maximum } = (isInt ? definition.range : definition.floatRange) || {}
  const valid = (isInt ? /^\d+$/ : /^\d+(\.\d+)?$/).test(value)
    && (minimum === undefined || Number(value) >= minimum)
    && (maximum === undefined || Number(value) <= maximum)
  if (valid) {
    return ''
  }
  const kind = isInt ? 'a whole number' : 'a number'
  if (minimum !== undefined && maximum !== undefined) {
    return `Enter ${kind} from ${minimum} to ${maximum}.`
  }
  return minimum !== undefined ? `Enter ${kind} of ${minimum} or more.` : `Enter ${kind}.`
}

export const getSettingError = (setting, drafts) => {
  const values = getCurrentValues(setting, drafts)
  return getChangedEngines(setting, drafts).map(engine => getValueError(setting, values[engine])).find(Boolean) || ''
}

// The drafts to keep after a save. `submitted` holds the drafts that the save sent.
// - A setting whose update failed keeps its drafts, so that the user can fix them.
// - A draft that the user entered while it was saving was not sent, so it is kept as well.
// A saved value that differs from its draft is no sign of a failure, because the manager normalizes
// the values that it accepts. For example, it trims spaces and saves the float 15.00 as 15.
export const getUnsavedDrafts = (data, drafts, submitted, failedNames) => data.reduce((result, setting) => {
  const failed = failedNames.includes(setting.name)
  getChangedEngines(setting, drafts).forEach((engine) => {
    const key = getFieldKey(setting, engine)
    if (failed || drafts[key] !== submitted[key]) {
      result[key] = drafts[key]
    }
  })
  return result
}, {})

// The payload of the setting/update action: setting name to new value, for the changed settings only.
export const getChangedPayload = (data, drafts) => data.filter(setting => isChanged(setting, drafts)).reduce((payload, setting) => {
  const values = getCurrentValues(setting, drafts)
  return { ...payload, [setting.name]: '' in values ? values[''] : JSON.stringify(values) }
}, {})
