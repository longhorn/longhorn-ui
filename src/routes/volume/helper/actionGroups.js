/**
 * Shared layout for the bulk "More Actions" menu and the per-volume Operation menu.
 * The two menus use different keys for some of the same actions, so both are listed.
 */
export const ACTION_GROUPS = [
  {
    title: 'Volume Operations',
    keys: [
      'cloneVolume', 'bulkCloneVolume',
      'expandVolume', 'cancelExpansion',
      'trimFilesystem',
    ],
  },
  {
    title: 'Replica Scheduling',
    keys: [
      'updateReplicaCount', 'updateBulkReplicaCount',
      'updateDataLocality', 'updateBulkDataLocality',
      'updateReplicaAutoBalance',
      'updateReplicaSoftAntiAffinity',
      'updateReplicaZoneSoftAntiAffinity',
      'updateReplicaDiskSoftAntiAffinity',
    ],
  },
  {
    title: 'Replica Rebuilding',
    keys: [
      'offlineReplicaRebuilding',
      'updateReplicaRebuildingBandwidthLimit',
      'rebuildConcurrentSyncLimit',
    ],
  },
  {
    title: 'Snapshot & Backup',
    keys: [
      'updateBackupTargetName', 'updateBulkBackupTarget',
      'updateBackupEncryptionSecret',
      'updateSnapshotMaxCount',
      'updateSnapshotMaxSize',
      'updateFreezeFilesystemForSnapshot',
      'updateSnapshotDataIntegrity',
      'updateUnmapMarkSnapChainRemoved',
      'createSnapshotGroup',
    ],
  },
  {
    title: 'UBLK',
    keys: ['updateUblkNumberOfQueue', 'updateUblkQueueDepth'],
  },
]

const COMMON_KEYS = ['attach', 'detach', 'salvage', 'backups']
// Shown below the groups without a submenu
const UNGROUPED_KEYS = [
  'upgrade', 'engineUpgrade', 'rollback',
  'pvAndpvcCreate', 'createPVAndPVC',
  'updateAccessMode', 'updateBulkAccessMode',
  'changeVolume', 'bulkChangeVolume',
]
const DANGER_KEYS = ['delete']

/**
 * Split a flat action list into common actions, titled groups, ungrouped actions and destructive actions.
 * An action missing from the layout is kept in `common`, so it never disappears from the menu.
 */
export function groupActions(actions = []) {
  const pick = keys => keys.map(key => actions.find(item => item.key === key)).filter(Boolean)
  const known = [...COMMON_KEYS, ...UNGROUPED_KEYS, ...DANGER_KEYS, ...ACTION_GROUPS.flatMap(group => group.keys)]

  return {
    common: [...pick(COMMON_KEYS), ...actions.filter(item => !known.includes(item.key))],
    groups: ACTION_GROUPS
      .map(group => ({ title: group.title, items: pick(group.keys) }))
      .filter(group => group.items.length > 0),
    ungrouped: pick(UNGROUPED_KEYS),
    danger: pick(DANGER_KEYS),
  }
}

/**
 * @param {Array<[boolean, string]>} checks pairs of [blocked, reason]
 * @returns {string} reason of the first blocking check, or '' if the action is available
 */
export function getDisabledReason(checks) {
  const blocked = checks.find(([isBlocked]) => isBlocked)
  return blocked ? blocked[1] : ''
}

/**
 * Build a menu action. A disabled action shows why in its tooltip; an available one shows `tooltip`.
 * @param {string} key
 * @param {string} name
 * @param {Array<[boolean, string]>} checks pairs of [blocked, reason], the action is disabled if any is blocked
 * @param {string} tooltip shown only while the action is available
 */
export function createAction(key, name, checks = [], tooltip = '') {
  const reason = getDisabledReason(checks)
  return { key, name, disabled: reason !== '', tooltip: reason || tooltip }
}

const STANDBY = 'Not available for disaster recovery volumes'

// Disabled reasons for the Operation menu of one volume
export const VOLUME_REASONS = {
  UNSUPPORTED: 'Not supported by the volume in its current state',
  STANDBY,
  RESTORING: 'The volume is being restored',
  UPGRADING: 'The volume is upgrading its engine',
}

// Disabled reasons for the bulk actions on the selected volumes
export const BULK_REASONS = {
  UNSUPPORTED: 'Not supported by the selected volumes in their current state',
  STANDBY,
  RESTORING: 'A selected volume is being restored',
  UPGRADING: 'A selected volume is upgrading its engine',
  IN_TRANSITION: 'A selected volume is changing state or upgrading its engine',
  NO_SELECTION: 'Select at least one volume',
}
