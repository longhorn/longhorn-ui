import { ACTION_GROUPS, groupActions, getDisabledReason, createAction } from '../actionGroups'

describe('actionGroups', () => {
  it('splits actions into common, groups, ungrouped and danger in layout order', () => {
    const result = groupActions([
      { key: 'delete' }, { key: 'expandVolume' }, { key: 'updateReplicaCount' }, { key: 'detach' }, { key: 'attach' }, { key: 'cloneVolume' }, { key: 'updateAccessMode' }, { key: 'pvAndpvcCreate' },
    ])
    expect(result.common.map(item => item.key)).toEqual(['attach', 'detach'])
    expect(result.ungrouped.map(item => item.key)).toEqual(['pvAndpvcCreate', 'updateAccessMode'])
    expect(result.danger.map(item => item.key)).toEqual(['delete'])
    expect(result.groups.map(group => [group.title, group.items.map(item => item.key)])).toEqual([
      ['Volume Operations', ['cloneVolume', 'expandVolume']],
      ['Replica Scheduling', ['updateReplicaCount']],
    ])
  })

  it('keeps an action that is not in the layout', () => {
    expect(groupActions([{ key: 'somethingNew' }]).common).toEqual([{ key: 'somethingNew' }])
  })

  it('assigns each key to one group only', () => {
    const keys = ACTION_GROUPS.flatMap(group => group.keys)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('getDisabledReason returns the first blocking reason', () => {
    expect(getDisabledReason([[false, 'a'], [true, 'b'], [true, 'c']])).toBe('b')
    expect(getDisabledReason([[false, 'a']])).toBe('')
  })

  it('createAction shows the disabled reason before the tooltip', () => {
    expect(createAction('detach', 'Detach', [[true, 'not attached']], 'RWX warning')).toEqual({ key: 'detach', name: 'Detach', disabled: true, tooltip: 'not attached' })
    expect(createAction('detach', 'Detach', [[false, 'not attached']], 'RWX warning')).toEqual({ key: 'detach', name: 'Detach', disabled: false, tooltip: 'RWX warning' })
    expect(createAction('delete', 'Delete')).toEqual({ key: 'delete', name: 'Delete', disabled: false, tooltip: '' })
  })
})
