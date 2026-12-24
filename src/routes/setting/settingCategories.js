// The tab order. The categories are the SettingCategory values in types/setting.go of longhorn-manager.
// A category that is not listed here comes after these.
const CATEGORY_ORDER = ['system info', 'general', 'snapshot', 'backup', 'scheduling', 'rebuilding', 'backing image', 'orphan', 'upgrade', 'danger Zone']

const capitalize = word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()

const getCategoryIndex = category => (CATEGORY_ORDER.includes(category) ? CATEGORY_ORDER.indexOf(category) : CATEGORY_ORDER.length)

const DANGER_ZONE = 'danger Zone'

export const isDangerZone = setting => setting.definition.category === DANGER_ZONE

// One tab for each setting category that the manager returns.
export const getTabs = (data) => {
  const settings = data.filter(setting => setting.definition.type !== 'deprecated')
  return [...new Set(settings.map(setting => setting.definition.category))]
    .sort((a, b) => getCategoryIndex(a) - getCategoryIndex(b))
    .map(category => ({
      key: category.toLowerCase().replace(/\s+/g, '-'),
      name: category.split(' ').map(capitalize).join(' '),
      dangerZone: category === DANGER_ZONE,
      settings: settings.filter(setting => setting.definition.category === category),
    }))
}
