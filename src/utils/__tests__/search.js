import { filterItems, getSuggestions, parseSearch, searchList, updateSearch } from '../search'
import { enableQueryData } from '../dataDependency'
import { volumeSearch } from '../../routes/volume/search'
import { nodeSearch } from '../../routes/host/search'
import { recurringJobSearch } from '../../routes/recurringJob/search'
import { snapshotGroupSearch } from '../../routes/snapshotGroup/search'
import { backupVolumeSearch } from '../../routes/backup/search'
import { backupTargetSearch } from '../../routes/backupTarget/search'
import { systemBackupSearch, systemRestoreSearch } from '../../routes/systemBackups/search'
import { backingImageSearch, backupBackingImageSearch } from '../../routes/backingImage/search'
import { replicaDataOrphanSearch, instanceOrphanSearch } from '../../routes/orphanedData/search'
import { engineImageSearch } from '../../routes/engineimage/search'
import { instanceManagerSearch } from '../../routes/instanceManager/search'

// Defined at app startup and used by isVolumeImageUpgradable
beforeAll(() => {
  // eslint-disable-next-line no-extend-native
  String.prototype.hyphenToHump = function hyphenToHump() { return this.toString() }
})

const volume = (name, props) => ({
  name,
  state: 'attached',
  robustness: 'healthy',
  dataEngine: 'v1',
  currentImage: 'old',
  controllers: [{ hostId: 'node-a' }],
  replicas: [{ hostId: 'node-a', failedAt: '' }, { hostId: 'node-b', failedAt: '' }],
  numberOfReplicas: 2,
  kubernetesStatus: { namespace: 'db', pvName: `pv-${name}`, pvcName: `pvc-${name}`, pvStatus: 'Bound' },
  ...props,
})
const condition = status => ({ Ready: { status: status === 'down' ? 'False' : 'True' }, Schedulable: { status: status === 'unschedulable' ? 'False' : 'True' } })
const node = (name, status, props) => ({
  name,
  conditions: condition(status),
  allowScheduling: status !== 'disabled',
  disks: { d1: { allowScheduling: true, conditions: condition(), tags: [] } },
  ...props,
})

const lists = {
  volumes: [volumeSearch, [
    volume('one', { nodeSelector: ['fast'], recurringJobs: [{}] }),
    volume('two', { dataEngine: 'v2', controllers: [{ hostId: 'node-b' }], diskSelector: ['ssd'], revisionCounterDisabled: true }),
    volume('three', {
      robustness: 'degraded',
      replicas: [{ hostId: 'node-a', failedAt: '' }, { hostId: 'node-a', failedAt: '' }],
      kubernetesStatus: { namespace: '', pvName: '', pvcName: '', pvStatus: '' },
    }),
  ], [
    ['', ['one', 'two', 'three']],
    ['T', ['two', 'three']],
    ['-t', ['one']],
    ['status:degraded', ['three']],
    ['Status:Healthy', ['one', 'two']],
    ['status:healthy,degraded', ['one', 'two', 'three']],
    ['status:hea', ['one', 'two']],
    ['status:', ['one', 'two', 'three']],
    ['status:unknown', []],
    ['data-engine:v2', ['two']],
    ['node:node-b', ['two']],
    ['-node:node-b', ['one', 'three']],
    ['namespace:db', ['one', 'two']],
    ['pv:pv-o', ['one']],
    ['pvc:pvc-t', ['two']],
    ['pv-status:none', ['three']],
    ['pv-status:bound', ['one', 'two']],
    ['node-tag:fast', ['one']],
    ['disk-tag:ssd', ['two']],
    ['node-redundancy:no', ['three']],
    ['scheduled:yes', ['one']],
    ['scheduled:no', ['two', 'three']],
    ['engine-upgradable:yes', ['one']],
    ['revision-counter-disabled:yes', ['two']],
    ['namespace:db  -data-engine:v2 ', ['one']],
    ['namespace:db status:degraded', []],
    ['foo:bar', []],
  ], { image: 'new' }],
  nodes: [nodeSearch, [
    node('ok', 'schedulable', { tags: ['fast'] }),
    node('full', 'unschedulable'),
    node('leaving', 'unschedulable', { autoEvicting: true }),
    node('off', 'disabled'),
    node('dead', 'down', { disks: { d1: { conditions: condition(), tags: ['SSD', 'nvme'] } } }),
  ], [
    ['status:schedulable', ['ok']],
    ['status:unschedulable', ['full', 'leaving']],
    ['status:auto-evicting', ['leaving']],
    ['status:disabled', ['off']],
    ['status:down', ['dead']],
    ['node-tag:fast', ['ok']],
    ['disk-tag:ssd', ['dead']],
    ['-status:down o', ['ok', 'off']],
  ]],
  recurringJobs: [recurringJobSearch, [
    { name: 'a', task: 'snapshot', groups: ['default'], labels: { app: 'db' } },
    { name: 'b', task: 'snapshot-cleanup', groups: null, labels: null, retentionPolicy: 'age-based' },
  ], [
    ['type:snapshot', ['a']],
    ['type:snapshot-c', ['b']],
    ['group:default', ['a']],
    ['label:app', ['a']],
    ['label:app=db', ['a']],
    ['retention-policy:count-based', ['a']],
    ['retention-policy:age-based', ['b']],
  ]],
  snapshotGroups: [snapshotGroupSearch, [
    { name: 'a', status: { phase: 'Ready' } },
    { name: 'b', phase: 'Failed' },
    { name: 'c', status: { phase: 'Ready' }, degraded: true },
    { name: 'd' },
  ], [
    ['status:ready', ['a']],
    ['status:failed', ['b']],
    ['status:degraded', ['c']],
    ['status:in-progress', ['d']],
  ]],
  backupVolumes: [backupVolumeSearch, [
    { name: 'a', volumeName: 'vol-1', backupTargetName: 'default' },
    { name: 'b', volumeName: 'vol-2', backupTargetName: 's3' },
  ], [
    ['vol-1', ['a']],
    ['backup-target:s3', ['b']],
  ]],
  backupTargets: [backupTargetSearch, [
    { name: 'a', available: true, backupTargetURL: 'nfs://10.0.0.1:/backup', credentialSecret: '', pollInterval: '5m0s' },
    { name: 'b', available: false, backupTargetURL: 's3://bucket@us-east-1/', credentialSecret: 'aws', pollInterval: '0s' },
  ], [
    ['status:available', ['a']],
    ['status:error', ['b']],
    ['url:nfs://10.0.0.1:/backup', ['a']],
    ['credential-secret:aws', ['b']],
    ['poll-interval:5m', ['a']],
  ]],
  systemBackups: [systemBackupSearch, [
    { name: 'a', state: 'Ready', version: 'v1.10.0' },
    { name: 'b', state: 'Error', version: '' },
  ], [
    ['state:ready', ['a']],
    ['-state:ready', ['b']],
    ['version:v1.10', ['a']],
  ]],
  systemRestores: [systemRestoreSearch, [{ name: 'a', state: 'Completed', version: '' }], [['state:completed', ['a']]]],
  backingImages: [backingImageSearch, [
    { name: 'a', uuid: 'aaaa', sourceType: 'download', minNumberOfCopies: 1, nodeSelector: ['fast'], diskSelector: null },
    { name: 'b', uuid: 'bbbb', sourceType: 'clone', minNumberOfCopies: 3, diskSelector: ['ssd'] },
  ], [
    ['uuid:bb', ['b']],
    ['created-from:download', ['a']],
    ['minimum-copies:3', ['b']],
    ['node-tag:fast', ['a']],
    ['disk-tag:ssd', ['b']],
  ]],
  backingImageBackups: [backupBackingImageSearch, [
    { name: 'a', backingImageName: 'parrot', state: 'Completed', url: 's3://x', backupTargetName: 'default' },
    { name: 'b', backingImageName: 'cirros', state: 'Error', url: '', backupTargetName: 'other' },
  ], [
    ['parrot', ['a']],
    ['state:error', ['b']],
    ['url:s3://x', ['a']],
    ['backup-target:other', ['b']],
  ]],
  replicaDataOrphans: [replicaDataOrphanSearch, [
    { name: 'a', nodeID: 'node-a', parameters: { DiskName: 'disk-1', DiskPath: '/var/lib/longhorn/', DataName: 'pvc-1' } },
    { name: 'b', nodeID: 'node-b', parameters: { DiskName: 'disk-2', DiskPath: '/mnt/', DataName: 'pvc-2' } },
  ], [
    ['node:node-b', ['b']],
    ['disk-name:disk-1', ['a']],
    ['disk-path:/mnt', ['b']],
    ['directory-name:pvc-1', ['a']],
  ]],
  instanceOrphans: [instanceOrphanSearch, [
    { name: 'a', nodeID: 'node-a', orphanType: 'engine-instance', dataEngine: 'v1', parameters: { InstanceName: 'e-1', InstanceManager: 'im-1' } },
    { name: 'b', nodeID: 'node-b', orphanType: 'replica-instance', dataEngine: 'v2', parameters: { InstanceName: 'r-1', InstanceManager: 'im-2' } },
  ], [
    ['node:node-b', ['b']],
    ['instance-name:e-1', ['a']],
    ['instance-manager:im-2', ['b']],
    ['instance-type:engine', ['a']],
    ['data-engine:v2', ['b']],
  ]],
  engineImages: [engineImageSearch, [
    { name: 'a', image: 'docker.io/longhornio/longhorn-engine:v1', state: 'deployed' },
    { name: 'b', image: 'docker.io/longhornio/longhorn-engine:v2', state: 'deployed', incompatible: true },
  ], [
    ['docker.io/longhornio/longhorn-engine:v1', ['a']],
    ['status:incompatible', ['b']],
    ['status:deployed', ['a']],
  ]],
  instanceManagers: [instanceManagerSearch, [
    { name: 'a', currentState: 'running', managerType: 'aio', nodeID: 'node-a', image: 'repo/im:v1' },
    { name: 'b', currentState: 'error', managerType: 'replica', nodeID: 'node-b', image: 'repo/im:v2' },
  ], [
    ['state:running', ['a']],
    ['type:replica', ['b']],
    ['node:node-a', ['a']],
    ['image:repo/im:v2', ['b']],
  ]],
}

describe.each(Object.entries(lists))('%s', (_, [definition, items, cases, context]) => {
  it.each(cases)('"%s"', (query, expected) => {
    expect(filterItems(definition, items, query, context).map(item => item.name)).toEqual(expected)
  })

  it('tests every qualifier', () => {
    const keys = definition.qualifiers.map(({ key }) => key)
    expect(new Set(keys).size).toBe(keys.length)
    const tested = cases.map(([query]) => query.replace(/^-/, '').split(':')[0])
    if (definition !== systemRestoreSearch) expect(tested).toEqual(expect.arrayContaining(keys))
  })

  it('suggests values that match, and copes with items without data', () => {
    definition.qualifiers.filter(({ values }) => !values).forEach(({ key }) => {
      const { options } = getSuggestions(definition, items, `${key}:`, key.length + 1)
      options.forEach(({ text }) => expect(filterItems(definition, items, `${key}:${text}`)).not.toEqual([]))
      expect(filterItems(definition, [{}], `${key}:x`)).toEqual([])
    })
    expect(filterItems(definition, undefined, 'x')).toEqual([])
  })
})

describe('getSuggestions', () => {
  const items = [volume('one'), volume('two', { controllers: [{ hostId: 'node-b' }] })]
  const labels = (query, caret = query.length) => getSuggestions(volumeSearch, items, query, caret).options.map(item => item.label)
  const apply = (query, index, caret = query.length) => {
    const { start, end, options } = getSuggestions(volumeSearch, items, query, caret)
    return query.slice(0, start) + options[index].text + query.slice(end)
  }

  it('offers every qualifier for a new term', () => {
    expect(labels('')).toHaveLength(volumeSearch.qualifiers.length)
    expect(labels('status:healthy ')).toHaveLength(volumeSearch.qualifiers.length)
  })

  it('offers matching qualifiers and names', () => {
    expect(labels('two')).toEqual([])
    expect(labels('tw')).toEqual(['two'])
    expect(labels('disk')).toEqual(['Disk Tag'])
  })

  it('offers the values of a qualifier, without the ones already chosen', () => {
    expect(labels('node:')).toEqual(['node-a', 'node-b'])
    expect(labels('node:node-a,')).toEqual(['node-b'])
    expect(labels('node:node-a')).toEqual([])
  })

  it('leaves out values that cannot be written in a query', () => {
    expect(getSuggestions(volumeSearch, [volume('a', { nodeSelector: ['a b', 'c,d', 'e'] })], 'node-tag:', 9).options.map(item => item.label)).toEqual(['e'])
  })

  it('replaces only the part being typed', () => {
    expect(apply('-sta', 0)).toBe('-status:')
    expect(apply('foo node:node-a,b', 0)).toBe('foo node:node-a,node-b ')
    expect(apply('sta foo', 0, 2)).toBe('status: foo')
  })
})

describe('search in the URL', () => {
  it('round-trips the query', () => {
    expect(parseSearch(volumeSearch, `?${updateSearch('', ' status:healthy,degraded -node:a b ')}`)).toBe('status:healthy,degraded -node:a b')
    expect(updateSearch('?q=a', '  ')).toBe('')
    expect(parseSearch(volumeSearch, undefined)).toBe('')
  })

  it('keeps two lists on a page apart', () => {
    const search = updateSearch(updateSearch('', 'a'), 'b', 'restore-q')
    expect(parseSearch(systemBackupSearch, search)).toBe('a')
    expect(parseSearch(systemRestoreSearch, search, 'restore-q')).toBe('b')
    expect(updateSearch(search, '')).toBe('restore-q=b')
  })

  it.each([
    [volumeSearch, 'field=status&stateValue=inProgress', 'status:in-progress'],
    [volumeSearch, 'field=revisionCounter&revisionCounterValue=True', 'revision-counter-disabled:yes'],
    [volumeSearch, 'field=name&value=abc&stateValue=', 'abc'],
    [volumeSearch, 'field=host&value=node-a', 'node:node-a'],
    [nodeSearch, 'field=status&stateValue=schedulingDisabled', 'status:disabled'],
    [nodeSearch, 'field=NodeTag&value=fast', 'node-tag:fast'],
    [snapshotGroupSearch, 'field=status&value=InProgress', 'status:in-progress'],
    [backupVolumeSearch, 'field=volumeName&value=vol', 'vol'],
    [backupTargetSearch, 'field=available&value=error', 'status:error'],
    [instanceManagerSearch, 'field=nodeID&value=node-a', 'node:node-a'],
  ])('reads links of the single-field filter: %#', (definition, search, query) => {
    expect(parseSearch(definition, search)).toBe(query)
    expect(updateSearch(search, 'x')).toBe('q=x')
  })

  it('stays on the page and its tab, without loading the data again', () => {
    const dispatch = jest.fn(() => expect(enableQueryData('/orphanedData', 'orphanedData')).toBe(false))
    const clearSelection = jest.fn()
    const location = { pathname: '/orphanedData', hash: '#instance', search: '?q=a' }
    const { results, searchBarProps } = searchList(instanceOrphanSearch, [{ name: 'a' }, { name: 'b' }], { location, dispatch, clearSelection })
    expect(results).toEqual([{ name: 'a' }])
    searchBarProps.onSearch('b', { replace: true })
    expect(clearSelection).toHaveBeenCalledTimes(1)
    expect(enableQueryData('/orphanedData', 'orphanedData')).toBe(true)
    expect(dispatch.mock.calls[0][0].payload).toEqual({ method: 'replace', args: [{ pathname: '/orphanedData', hash: '#instance', search: 'q=b' }] })
  })
})
