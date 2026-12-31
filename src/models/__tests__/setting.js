import model from '../setting'
import { update } from '../../services/setting'

jest.mock('../../services/setting', () => ({ query: jest.fn(), update: jest.fn() }))
jest.mock('../../utils/websocket', () => ({ wsChanges: jest.fn(), updateState: jest.fn() }))

const data = ['accepted', 'rejected', 'unreachable', 'unchanged'].map(name => ({ name, value: 'old' }))

// Runs the update effect with the given result of each update request, and returns the actions that it puts.
// A result that is an Error is thrown into the effect.
const runUpdate = (payload, results, actions = []) => {
  const put = action => ({ put: action })
  put.resolve = put
  const effects = { put, call: (fn, arg) => ({ call: fn, arg }), select: () => ({ select: true }) }
  const saga = model.effects.update({ payload }, effects)
  let step = saga.next()
  while (!step.done) {
    const effect = step.value
    if (effect.put) {
      actions.push(effect.put)
    }
    let result
    if (effect.select) {
      result = data
    } else if (effect.call) {
      expect(effect.call).toBe(update)
      result = results[effect.arg.name]
    }
    step = result instanceof Error ? saga.throw(result) : saga.next(result)
  }
  return actions
}

describe('setting model', () => {
  it('reports the settings whose update request failed', () => {
    const actions = runUpdate(
      { accepted: 'new', rejected: 'new', unreachable: 'new', unchanged: 'old' },
      // request() resolves to undefined for an error response, and to code 1 when there is no response.
      { accepted: { code: 0, name: 'accepted', value: 'normalized' }, rejected: undefined, unreachable: { code: 1 } },
    )
    expect(actions).toEqual([
      { type: 'showSaving' },
      { type: 'updateSetting', payload: { code: 0, name: 'accepted', value: 'normalized' } },
      { type: 'query' },
      { type: 'hideSaving', payload: ['rejected', 'unreachable'] },
    ])
  })

  it('ends the saving when a request throws, and reports what it did not save', () => {
    const error = new Error('no link')
    const actions = []
    expect(() => runUpdate(
      { accepted: 'new', rejected: 'new', unreachable: 'new' },
      { accepted: { code: 0, name: 'accepted' }, rejected: error },
      actions,
    )).toThrow(error)
    expect(actions).toEqual([
      { type: 'showSaving' },
      { type: 'updateSetting', payload: { code: 0, name: 'accepted' } },
      { type: 'hideSaving', payload: ['rejected', 'unreachable'] },
    ])
  })

  it('keeps the saved value of an update response, without the fields of request()', () => {
    const payload = { code: 0, status: 200, message: 'OK', name: 'accepted', value: 'normalized', applied: true }
    const state = model.reducers.updateSetting({ data, saving: true }, { payload })
    expect(state.saving).toBe(true)
    expect(state.data).toEqual([{ name: 'accepted', value: 'normalized', applied: true }, ...data.slice(1)])
  })

  it('keeps the failed names when the saving ends', () => {
    const state = model.reducers.hideSaving({ saving: true, failedNames: [] }, { payload: ['rejected'] })
    expect(state).toEqual({ saving: false, failedNames: ['rejected'] })
  })
})
