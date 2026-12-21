import { schedulableNode, unschedulableNode, autoEvictingNode, schedulingDisabledNode, downNode } from '../../utils/filter'

const statusFilters = {
  schedulable: schedulableNode,
  unschedulable: unschedulableNode,
  'auto-evicting': autoEvictingNode,
  disabled: schedulingDisabledNode,
  down: downNode,
}

export const nodeSearch = {
  noun: 'nodes',
  name: { get: node => node.name, legacy: { field: 'name' } },
  qualifiers: [
    {
      key: 'status',
      name: 'Status',
      values: Object.keys(statusFilters),
      get: node => Object.keys(statusFilters).filter(status => statusFilters[status]([node]).length > 0),
      legacy: { field: 'status', param: 'stateValue', values: { autoEvicting: 'auto-evicting', schedulingDisabled: 'disabled' } },
    },
    { key: 'node-tag', name: 'Node Tag', get: node => node.tags || [], legacy: { field: 'NodeTag' } },
    { key: 'disk-tag', name: 'Disk Tag', get: node => Object.values(node.disks || {}).flatMap(disk => disk.tags || []), legacy: { field: 'DiskTag' } },
  ],
}
