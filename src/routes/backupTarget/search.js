export const backupTargetSearch = {
  noun: 'backup targets',
  name: { get: target => target.name, legacy: { field: 'name' } },
  qualifiers: [
    {
      key: 'status',
      name: 'Status',
      values: ['available', 'error'],
      get: target => (target.available ? 'available' : 'error'),
      legacy: { field: 'available' },
    },
    { key: 'url', name: 'URL', get: target => target.backupTargetURL, legacy: { field: 'backupTargetURL' } },
    { key: 'credential-secret', name: 'Credential Secret', get: target => target.credentialSecret, legacy: { field: 'credentialSecret' } },
    { key: 'poll-interval', name: 'Poll Interval', get: target => target.pollInterval, legacy: { field: 'pollInterval' } },
  ],
}
