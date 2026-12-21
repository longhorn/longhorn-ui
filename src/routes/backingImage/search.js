export const backingImageSearch = {
  noun: 'backing images',
  name: { get: image => image.name },
  qualifiers: [
    { key: 'uuid', name: 'UUID', get: image => image.uuid },
    { key: 'created-from', name: 'Created From', values: ['download', 'upload', 'export-from-volume', 'clone', 'restore'], get: image => image.sourceType },
    { key: 'minimum-copies', name: 'Minimum Copies', get: image => image.minNumberOfCopies },
    { key: 'node-tag', name: 'Node Tag', get: image => image.nodeSelector || [] },
    { key: 'disk-tag', name: 'Disk Tag', get: image => image.diskSelector || [] },
  ],
}

export const backupBackingImageSearch = {
  noun: 'backing image backups',
  name: { get: backup => backup.backingImageName, legacy: { field: 'name' } },
  qualifiers: [
    { key: 'state', name: 'State', get: backup => backup.state?.toLowerCase(), legacy: { field: 'state' } },
    { key: 'url', name: 'URL', get: backup => backup.url, legacy: { field: 'url' } },
    { key: 'backup-target', name: 'Backup Target', get: backup => backup.backupTargetName, legacy: { field: 'backupTargetName' } },
  ],
}
