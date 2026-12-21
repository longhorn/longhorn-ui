export const recurringJobSearch = {
  noun: 'recurring jobs',
  name: { get: job => job.name, legacy: { field: 'name' } },
  qualifiers: [
    { key: 'group', name: 'Group', get: job => job.groups || [], legacy: { field: 'groups' } },
    { key: 'label', name: 'Label', get: job => Object.entries(job.labels || {}).map(([key, value]) => `${key}=${value}`), legacy: { field: 'label' } },
    {
      key: 'type',
      name: 'Type',
      values: ['backup', 'backup-force-create', 'snapshot', 'snapshot-force-create', 'snapshot-delete', 'snapshot-cleanup', 'system-backup', 'filesystem-trim'],
      get: job => job.task,
      legacy: { field: 'type' },
    },
    {
      key: 'retention-policy',
      name: 'Retention Policy',
      values: ['count-based', 'age-based'],
      get: job => job.retentionPolicy || 'count-based',
      legacy: { field: 'retentionPolicy' },
    },
  ],
}
