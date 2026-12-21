const statuses = { InProgress: 'in-progress', Ready: 'ready', Failed: 'failed', Degraded: 'degraded' }

export function getPhase(record = {}) {
  // Degraded is a condition on a Ready group; surface it as the visible status.
  if (record.degraded) {
    return 'Degraded'
  }
  return record.status?.phase || record.phase || 'InProgress'
}

export const snapshotGroupSearch = {
  noun: 'snapshot groups',
  name: { get: group => group.name, legacy: { field: 'name' } },
  qualifiers: [
    {
      key: 'status',
      name: 'Status',
      values: Object.values(statuses),
      get: group => statuses[getPhase(group)],
      legacy: { field: 'status', values: statuses },
    },
  ],
}
