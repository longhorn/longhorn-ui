import { ORPHAN_TYPES } from '../../utils/orphanedData'

const name = { get: orphan => orphan.name }
const node = { key: 'node', name: 'Node', get: orphan => orphan.nodeID, legacy: { field: 'node' } }

export const replicaDataOrphanSearch = {
  noun: 'orphaned replica data',
  name,
  qualifiers: [
    node,
    { key: 'disk-name', name: 'Disk Name', get: orphan => orphan.parameters?.DiskName, legacy: { field: 'diskName' } },
    { key: 'disk-path', name: 'Disk Path', get: orphan => orphan.parameters?.DiskPath, legacy: { field: 'diskPath' } },
    { key: 'directory-name', name: 'Directory Name', get: orphan => orphan.parameters?.DataName, legacy: { field: 'directoryName' } },
  ],
}

export const instanceOrphanSearch = {
  noun: 'orphaned instances',
  name,
  qualifiers: [
    node,
    { key: 'instance-name', name: 'Instance Name', get: orphan => orphan.parameters?.InstanceName, legacy: { field: 'instanceName' } },
    { key: 'instance-manager', name: 'Instance Manager', get: orphan => orphan.parameters?.InstanceManager, legacy: { field: 'instanceManager' } },
    { key: 'instance-type', name: 'Instance Type', values: [ORPHAN_TYPES.ENGINE_INSTANCE, ORPHAN_TYPES.REPLICA_INSTANCE], get: orphan => orphan.orphanType, legacy: { field: 'orphanType' } },
    { key: 'data-engine', name: 'Data Engine', values: ['v1', 'v2'], get: orphan => orphan.dataEngine, legacy: { field: 'dataEngine' } },
  ],
}
