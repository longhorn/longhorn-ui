import { safeParseJSON } from '../../utils/formatDate'

const ENGINE_NAMES = { v1: 'V1', v2: 'V2', local: 'Local' }

export const getEngineName = engine => ENGINE_NAMES[engine] || engine

// The key of one input. A data engine specific setting has one input for each data engine.
export const getFieldKey = (setting, engine) => (engine ? `${setting.name}|${engine}` : setting.name)

// V1, V2, Local, and then any engine that this page does not know.
const byEngine = (a, b) => {
  const [indexA, indexB] = [a, b].map(engine => (engine in ENGINE_NAMES ? Object.keys(ENGINE_NAMES).indexOf(engine) : Infinity))
  return indexA === indexB ? 0 : indexA - indexB
}

const toFields = (setting, value) => {
  const { definition } = setting
  if (!definition.dataEngineSpecific) {
    return { '': String(value ?? '') }
  }
  const defaults = safeParseJSON(definition.default)
  const parsed = safeParseJSON(value || definition.default)
  // A plain value applies to every data engine that the setting supports.
  const values = parsed && typeof parsed === 'object' ? parsed : Object.keys(defaults).reduce((acc, engine) => ({ ...acc, [engine]: value }), {})
  return Object.keys(values).sort(byEngine).reduce((acc, engine) => ({ ...acc, [engine]: String(values[engine] ?? '') }), {})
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

// Longhorn fills in the "system info" settings, so they have no meaningful default.
export const isCustomized = (setting) => {
  if (setting.definition.readOnly || setting.definition.category === 'system info') {
    return false
  }
  const saved = getSavedValues(setting)
  const defaults = getDefaultValues(setting)
  return Object.keys(saved).some(engine => defaults[engine] !== undefined && saved[engine] !== defaults[engine])
}

export const formatValue = (setting, value) => {
  if (setting.definition.type === 'bool') {
    return value === 'true' ? 'Enabled' : 'Disabled'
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

// The payload of the setting/update action: setting name to new value, for the changed settings only.
export const getChangedPayload = (data, drafts) => data.filter(setting => isChanged(setting, drafts)).reduce((payload, setting) => {
  const values = getCurrentValues(setting, drafts)
  return { ...payload, [setting.name]: setting.definition.dataEngineSpecific ? JSON.stringify(values) : values[''] }
}, {})
