import { getClusterState, CLUSTER_STATE } from '../favicon'

describe('getClusterState', () => {
  const healthy = { state: 'attached', robustness: 'healthy' }
  const degraded = { state: 'attached', robustness: 'degraded' }
  const faulted = { state: 'detached', robustness: 'faulted' }
  const detached = { state: 'detached', robustness: 'healthy' }
  const attaching = { state: 'attaching', robustness: 'unknown' }

  it('returns null when there is no volume data', () => {
    expect(getClusterState([])).toBe(null)
    expect(getClusterState(null)).toBe(null)
  })

  it('returns healthy when every volume is healthy', () => {
    expect(getClusterState([healthy, healthy])).toBe(CLUSTER_STATE.HEALTHY)
  })

  it('ignores detached volumes', () => {
    expect(getClusterState([healthy, detached])).toBe(CLUSTER_STATE.HEALTHY)
    expect(getClusterState([detached])).toBe(null)
  })

  it('returns degraded when any volume is degraded', () => {
    expect(getClusterState([healthy, degraded])).toBe(CLUSTER_STATE.DEGRADED)
  })

  it('returns inProgress when any volume is in progress', () => {
    expect(getClusterState([healthy, attaching])).toBe(CLUSTER_STATE.IN_PROGRESS)
  })

  it('always shows the worst applicable state', () => {
    expect(getClusterState([healthy, degraded, attaching])).toBe(CLUSTER_STATE.DEGRADED)
    expect(getClusterState([healthy, degraded, faulted])).toBe(CLUSTER_STATE.FAULTED)
  })
})
