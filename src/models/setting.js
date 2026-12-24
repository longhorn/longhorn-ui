import { query, update } from '../services/setting'
import { wsChanges, updateState } from '../utils/websocket'
import { enableQueryData } from '../utils/dataDependency'

export default {
  ws: null,
  namespace: 'setting',
  state: {
    data: [],
    resourceType: 'setting',
    saving: false,
    // The names of the settings that the last save could not update.
    failedNames: [],
    socketStatus: 'closed',
  },
  subscriptions: {
    setup({ dispatch, history }) {
      history.listen(location => {
        if (enableQueryData(location.pathname, 'setting')) {
          dispatch({
            type: 'query',
            payload: {},
          })
        }
      })
    },
  },
  effects: {
    *query({
      payload,
    }, { call, put }) {
      const data = yield call(query, payload)
      yield put({ type: 'querySetting', payload: { ...data } })
    },
    *update({ payload }, { call, put, select }) {
      yield put({ type: 'showSaving' })
      // A setting leaves this list when it is saved, so the list also holds the ones that an error skips.
      let failedNames = Object.keys(payload)
      try {
        for (const key of Object.keys(payload)) {
          const data = yield select(({ setting }) => setting.data)
          const found = data.find(setting => setting.name === key)
          let saved = true
          if (found && found.value !== payload[key]) {
            // A failed request resolves without the code 0 of a response.
            const result = yield call(update, { ...found, value: payload[key] })
            saved = !!result && result.code === 0
            if (saved) {
              // Keep the saved value, so that the page shows it even when the query below fails.
              yield put({ type: 'updateSetting', payload: result })
            }
          }
          if (saved) {
            failedNames = failedNames.filter(name => name !== key)
          }
        }
        // Wait for the saved values, so that the page shows them when the saving ends.
        yield put.resolve({ type: 'query' })
      } finally {
        // End the saving even when an effect throws. Otherwise the page stays behind the spinner.
        yield put({ type: 'hideSaving', payload: failedNames })
      }
    },
    *startWS({
      payload,
    }, { select }) {
      let ws = yield select(state => state.setting.ws)
      if (ws) {
        ws.open()
      } else {
        wsChanges(payload.dispatch, payload.type, '1s', payload.ns)
      }
    },
    *stopWS({
      // eslint-disable-next-line no-unused-vars
      payload,
    }, { select }) {
      let ws = yield select(state => state.setting.ws)
      if (ws) {
        ws.close(1000)
      }
    },
  },
  reducers: {
    updateBackground(state, action) {
      return updateState(state, action)
    },
    querySetting(state, action) {
      return {
        ...state,
        ...action.payload,
      }
    },
    // Replaces one setting with the response of its update request.
    updateSetting(state, action) {
      // request() adds these three fields to the setting that the manager returns.
      const { code, status, message, ...saved } = action.payload
      return {
        ...state,
        data: state.data.map(setting => (setting.name === saved.name ? saved : setting)),
      }
    },
    showSaving(state) {
      return {
        ...state,
        saving: true,
      }
    },
    hideSaving(state, action) {
      return {
        ...state,
        saving: false,
        failedNames: action.payload || [],
      }
    },
    updateSocketStatus(state, action) {
      return { ...state, socketStatus: action.payload }
    },
    updateWs(state, action) {
      return { ...state, ws: action.payload }
    },
  },
}
