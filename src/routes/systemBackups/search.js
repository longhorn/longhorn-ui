const qualifiers = [
  { key: 'state', name: 'State', get: item => item.state?.toLowerCase() },
  { key: 'version', name: 'Version', get: item => item.version },
]

export const systemBackupSearch = { noun: 'system backups', name: { get: item => item.name }, qualifiers }

export const systemRestoreSearch = { noun: 'system restores', name: { get: item => item.name }, qualifiers }
