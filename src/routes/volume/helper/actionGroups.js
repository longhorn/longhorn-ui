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
