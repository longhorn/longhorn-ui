// The tab order. A category that is not listed here comes after these.
const CATEGORY_ORDER = ['system info', 'general', 'scheduling', 'snapshot', 'backup', 'upgrade', 'orphan', 'danger Zone']

const getCategoryIndex = category => (CATEGORY_ORDER.includes(category) ? CATEGORY_ORDER.indexOf(category) : CATEGORY_ORDER.length)

const REJECTED_WHILE_ATTACHED = 'Longhorn rejects the change while volumes of this data engine are attached.'
const APPLIED_AFTER_DETACH = 'Longhorn saves the value now and applies it after all volumes are detached.'
const RECREATES_INSTANCE_MANAGERS = 'Longhorn recreates the instance manager pods that have no running instances.'

const DANGER_ZONE_EFFECTS = {
  'v1-data-engine': REJECTED_WHILE_ATTACHED,
  'v2-data-engine': REJECTED_WHILE_ATTACHED,
  'local-data-engine': REJECTED_WHILE_ATTACHED,
  'data-engine-interrupt-mode-enabled': REJECTED_WHILE_ATTACHED,
  'taint-toleration': APPLIED_AFTER_DETACH,
  'system-managed-components-node-selector': APPLIED_AFTER_DETACH,
  'priority-class': APPLIED_AFTER_DETACH,
  'storage-network': APPLIED_AFTER_DETACH,
  'endpoint-network-for-rwx-volume': 'Longhorn saves the value now and applies it after the RWX volumes that use it are detached.',
  'data-engine-cpu-isolation-enabled': RECREATES_INSTANCE_MANAGERS,
  'data-engine-dedicated-main-core-enabled': RECREATES_INSTANCE_MANAGERS,
  'data-engine-iobuf-small-pool-size': RECREATES_INSTANCE_MANAGERS,
  'data-engine-iobuf-large-pool-size': RECREATES_INSTANCE_MANAGERS,
  'instance-manager-pod-liveness-probe-timeout': RECREATES_INSTANCE_MANAGERS,
  'system-managed-csi-components-resource-limits': 'Volume provisioning, attachment and snapshots can be delayed while the CSI components restart.',
}

export const isDangerZone = setting => setting.definition.category === 'danger Zone'

// What happens when the setting is changed. Undefined when there is nothing to add to its description.
export const getDangerZoneEffect = setting => DANGER_ZONE_EFFECTS[setting.name]

// One tab for each setting category that the manager returns.
export const getTabs = (data) => {
  const settings = data.filter(setting => setting.definition.type !== 'deprecated')
  return [...new Set(settings.map(setting => setting.definition.category))]
    .sort((a, b) => getCategoryIndex(a) - getCategoryIndex(b))
    .map(category => ({
      key: category.toLowerCase().replace(/\s+/g, '-'),
      name: category.split(' ').map(word => word.firstUpperCase()).join(' '),
      settings: settings.filter(setting => setting.definition.category === category),
    }))
}
