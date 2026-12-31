import { formatValues, getChangedPayload, getSavedValues, getUnsavedDrafts, isChanged, isCustomized } from '../settingValues'

const cpu = {
  name: 'guaranteed-instance-manager-cpu',
  value: '{"local":"1","v1":"12","v2":"12"}',
  definition: { type: 'float', dataEngineSpecific: true, default: '{"v1":"12","v2":"12","local":"1"}' },
}
const target = { name: 'backup-target', value: 's3://bucket', definition: { type: 'string', default: '' } }

describe('settingValues', () => {
  it('formatValues shows a bool as True or False, also for each data engine', () => {
    const purge = { name: 'disable-snapshot-purge', value: 'false', definition: { type: 'bool', default: 'false' } }
    const counter = { name: 'disable-revision-counter', value: '{"v1":"true"}', definition: { type: 'bool', dataEngineSpecific: true, default: '{"v1":"true"}' } }
    expect(formatValues(purge, getSavedValues(purge))).toBe('False')
    expect(formatValues(counter, getSavedValues(counter))).toBe('V1: True')
    expect(formatValues(target, { '': '' })).toBe('Not set')
  })

  it('a bool in another spelling that the manager accepts is no customized value', () => {
    const rebuild = { name: 'offline-replica-rebuilding', value: 'False', definition: { type: 'bool', default: 'false' } }
    expect(getSavedValues(rebuild)).toEqual({ '': 'false' })
    expect(isCustomized(rebuild)).toBe(false)
    expect(isChanged(rebuild, { 'offline-replica-rebuilding': 'false' })).toBe(false)
  })

  it('a saved value that is no bool is shown as it is, and can be reset', () => {
    const rebuild = { name: 'offline-replica-rebuilding', value: 'disabled', definition: { type: 'bool', default: 'false' } }
    expect(formatValues(rebuild, getSavedValues(rebuild))).toBe('disabled')
    expect(isCustomized(rebuild)).toBe(true)
    expect(isChanged(rebuild, { 'offline-replica-rebuilding': 'false' })).toBe(true)
  })

  it('isCustomized with drafts compares the value on the page with the default', () => {
    const policy = { name: 'pull-policy', value: 'always', definition: { type: 'string', default: 'if-not-present' } }
    expect(isCustomized(policy)).toBe(true)
    expect(isCustomized(policy, { 'pull-policy': 'never' })).toBe(true)
    expect(isCustomized(policy, { 'pull-policy': 'if-not-present' })).toBe(false)
  })

  it('a data engine that the saved value lacks takes its default', () => {
    const replicas = {
      name: 'default-replica-count',
      value: '{"v1":"1","v2":"2"}',
      definition: { type: 'int', dataEngineSpecific: true, default: '{"v1":"3","v2":"3","local":"1"}' },
    }
    expect(getSavedValues(replicas)).toEqual({ v1: '1', v2: '2', local: '1' })
    expect(Object.keys(getSavedValues(replicas))).toEqual(['v1', 'v2', 'local'])
    expect(isChanged(replicas, {})).toBe(false)
    expect(getChangedPayload([replicas], { 'default-replica-count|local': '2' })).toEqual({ 'default-replica-count': '{"v1":"1","v2":"2","local":"2"}' })
  })

  it('getChangedPayload sends the changed settings only', () => {
    const drafts = { 'guaranteed-instance-manager-cpu|v1': '15.00' }
    expect(getChangedPayload([cpu, target], drafts)).toEqual({
      'guaranteed-instance-manager-cpu': '{"v1":"15.00","v2":"12","local":"1"}',
    })
  })

  describe('getSavedValues', () => {
    const policy = {
      name: 'policy',
      value: '{"v2":"b","v1":"a"}',
      definition: { type: 'string', dataEngineSpecific: true, default: '{"v1":"a","v2":"a"}' },
    }

    it('returns one value for each data engine, in the order of the page', () => {
      expect(Object.entries(getSavedValues(policy))).toEqual([['v1', 'a'], ['v2', 'b']])
    })

    it('applies a plain value to every data engine of the default', () => {
      expect(getSavedValues({ ...policy, value: 'best-effort' })).toEqual({ v1: 'best-effort', v2: 'best-effort' })
      expect(getSavedValues({ ...cpu, value: '15' })).toEqual({ v1: '15', v2: '15', local: '15' })
      expect(getSavedValues({ ...policy, value: '' })).toEqual({ v1: 'a', v2: 'a' })
    })

    it('falls back to one field when the default has no data engines', () => {
      const broken = { ...policy, value: 'best-effort', definition: { ...policy.definition, default: 'disabled' } }
      expect(getSavedValues(broken)).toEqual({ '': 'best-effort' })
      expect(getChangedPayload([broken], { policy: 'strict' })).toEqual({ policy: 'strict' })
    })
  })

  describe('getUnsavedDrafts', () => {
    // The manager saved 15.00 as 15, and trimmed the space of the backup target.
    const drafts = { 'guaranteed-instance-manager-cpu|v1': '15.00', 'backup-target': 's3://other ' }
    const saved = [
      { ...cpu, value: '{"local":"1","v1":"15","v2":"12"}' },
      { ...target, value: 's3://other' },
    ]

    it('drops the draft of a saved setting, even when the manager normalized its value', () => {
      expect(saved.every(setting => isChanged(setting, drafts))).toBe(true)
      expect(getUnsavedDrafts(saved, drafts, drafts, [])).toEqual({})
    })

    it('keeps the draft of a setting whose update failed', () => {
      expect(getUnsavedDrafts([saved[0], target], drafts, drafts, ['backup-target'])).toEqual({ 'backup-target': 's3://other ' })
    })

    it('keeps only the changed data engines of a failed setting', () => {
      const failedDrafts = { 'guaranteed-instance-manager-cpu|v1': '99', 'guaranteed-instance-manager-cpu|v2': '12' }
      expect(getUnsavedDrafts([cpu], failedDrafts, failedDrafts, [cpu.name])).toEqual({ 'guaranteed-instance-manager-cpu|v1': '99' })
    })

    it('keeps a draft that reverts a value while it was saving', () => {
      // The save sent the new backup target, and the user typed the old one back before it ended.
      const latest = { 'backup-target': 's3://bucket' }
      expect(getUnsavedDrafts([saved[1]], latest, { 'backup-target': 's3://other ' }, [])).toEqual(latest)
    })

    it('keeps a draft that the user entered while it was saving', () => {
      // After the save sent v1 and the backup target, the user changed v1 again and edited v2.
      const latest = { ...drafts, 'guaranteed-instance-manager-cpu|v1': '20', 'guaranteed-instance-manager-cpu|v2': '30' }
      expect(getUnsavedDrafts(saved, latest, drafts, [])).toEqual({
        'guaranteed-instance-manager-cpu|v1': '20',
        'guaranteed-instance-manager-cpu|v2': '30',
      })
    })
  })
})
