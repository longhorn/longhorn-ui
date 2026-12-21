import {
  healthyVolume,
  inProgressVolume,
  degradedVolume,
  detachedVolume,
  faultedVolume,
  isVolumeImageUpgradable,
  isVolumeSchedule,
  isVolumeRelicaRedundancy,
  isVolumeRelicaLimited,
  isVolumeReplicaNotRedundancy,
} from '../../utils/filter'

const statusFilters = {
  healthy: healthyVolume,
  'in-progress': inProgressVolume,
  degraded: degradedVolume,
  faulted: faultedVolume,
  detached: detachedVolume,
}

const redundancyTests = {
  yes: isVolumeRelicaRedundancy,
  limited: isVolumeRelicaLimited,
  no: isVolumeReplicaNotRedundancy,
}

const yesNo = value => (value ? 'yes' : 'no')

/** The context is the default engine image */
export const volumeSearch = {
  noun: 'volumes',
  name: { get: volume => volume.name, legacy: { field: 'name' } },
  qualifiers: [
    {
      key: 'status',
      name: 'Status',
      values: Object.keys(statusFilters),
      get: volume => Object.keys(statusFilters).filter(status => statusFilters[status]([volume]).length > 0),
      legacy: { field: 'status', param: 'stateValue', values: { inProgress: 'in-progress' } },
    },
    { key: 'data-engine', name: 'Data Engine', values: ['v1', 'v2'], get: volume => volume.dataEngine },
    { key: 'node', name: 'Node', get: volume => (volume.controllers || []).map(controller => controller.hostId), legacy: { field: 'host' } },
    { key: 'namespace', name: 'Namespace', get: volume => volume.kubernetesStatus?.namespace, legacy: { field: 'namespace' } },
    { key: 'pv', name: 'PV Name', get: volume => volume.kubernetesStatus?.pvName, legacy: { field: 'pvName' } },
    { key: 'pvc', name: 'PVC Name', get: volume => volume.kubernetesStatus?.pvcName, legacy: { field: 'pvcName' } },
    {
      key: 'pv-status',
      name: 'PV Status',
      values: ['none', 'available', 'bound', 'released'],
      get: volume => volume.kubernetesStatus?.pvStatus || 'none',
      legacy: { field: 'pvStatus', param: 'pvStatusValue' },
    },
    { key: 'node-tag', name: 'Node Tag', get: volume => volume.nodeSelector || [], legacy: { field: 'NodeTag' } },
    { key: 'disk-tag', name: 'Disk Tag', get: volume => volume.diskSelector || [], legacy: { field: 'DiskTag' } },
    {
      key: 'node-redundancy',
      name: 'Node Redundancy',
      values: Object.keys(redundancyTests),
      get: volume => Object.keys(redundancyTests).filter(level => redundancyTests[level](volume)),
      legacy: { field: 'replicaNodeRedundancy', param: 'nodeRedundancyValue' },
    },
    {
      key: 'scheduled',
      name: 'Scheduled',
      values: ['yes', 'no'],
      get: volume => yesNo(isVolumeSchedule(volume)),
      legacy: { field: 'schedule', param: 'scheduleValue' },
    },
    {
      key: 'engine-upgradable',
      name: 'Engine Image Upgradable',
      values: ['yes', 'no'],
      get: (volume, defaultImage) => yesNo(isVolumeImageUpgradable(volume, defaultImage)),
      legacy: { field: 'engineImageUpgradable', param: 'engineImageUpgradableValue' },
    },
    {
      key: 'revision-counter-disabled',
      name: 'Revision Counter Disabled',
      values: ['yes', 'no'],
      get: volume => yesNo(volume.revisionCounterDisabled),
      legacy: { field: 'revisionCounter', param: 'revisionCounterValue', values: { True: 'yes', False: 'no' } },
    },
  ],
}
