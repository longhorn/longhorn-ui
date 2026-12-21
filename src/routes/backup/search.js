export const backupVolumeSearch = {
  noun: 'backups',
  name: { get: backup => backup.volumeName, legacy: { field: 'volumeName' } },
  qualifiers: [
    { key: 'backup-target', name: 'Backup Target', get: backup => backup.backupTargetName, legacy: { field: 'backupTargetName' } },
  ],
}
