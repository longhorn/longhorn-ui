export const instanceManagerSearch = {
  noun: 'instance managers',
  name: { get: manager => manager.name, legacy: { field: 'name' } },
  qualifiers: [
    { key: 'state', name: 'State', get: manager => manager.currentState, legacy: { field: 'currentState' } },
    { key: 'type', name: 'Type', get: manager => manager.managerType, legacy: { field: 'managerType' } },
    { key: 'node', name: 'Node', get: manager => manager.nodeID, legacy: { field: 'nodeID' } },
    { key: 'image', name: 'Instance Manager Image', get: manager => manager.image, legacy: { field: 'image' } },
  ],
}
