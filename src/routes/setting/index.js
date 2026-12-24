import React from 'react'
import PropTypes from 'prop-types'
import queryString from 'query-string'
import { connect } from 'dva'
import { message } from 'antd'
import SettingForm from './setting'
import LeaveSettingsModal from './LeaveSettingsModal'
import { Prompt } from 'dva/router'
import { formatValues, getChangedEngines, getChangedPayload, getCurrentValues, getFieldKey, getSavedValues, isChanged } from './settingValues'

class Setting extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      // Edited values by field key. A draft counts as a change only while it differs from the saved value.
      drafts: {},
      saveFailed: false,
      modalVisible: false,
      nextLocation: null,
      confirmedNavigation: false,
    }
  }

  componentDidUpdate(prevProps) {
    const { setting } = this.props
    if (prevProps.setting.saving && !setting.saving) {
      this.handleSaved()
    }
  }

  // A setting that the manager rejected keeps its draft, so that the user can fix it.
  handleSaved = () => {
    const { setting: { data } } = this.props
    const { drafts } = this.state
    const rejected = data.filter(setting => isChanged(setting, drafts))
    if (rejected.length === 0) {
      message.success('Settings saved')
    }
    this.setState({
      saveFailed: rejected.length > 0,
      drafts: rejected.reduce((result, setting) => {
        getChangedEngines(setting, drafts).forEach((engine) => {
          const key = getFieldKey(setting, engine)
          result[key] = drafts[key]
        })
        return result
      }, {}),
    })
  }

  showModal = (location) => this.setState({
    modalVisible: true,
    nextLocation: location,
  })

  closeModal = (callback) => this.setState({
    modalVisible: false,
  }, callback)

  getChangedSettings = () => this.props.setting.data.filter(setting => isChanged(setting, this.state.drafts))

  handleBlockedNavigation = (nextLocation) => {
    const { confirmedNavigation } = this.state
    const isSamePage = nextLocation.pathname === this.props.location.pathname

    if (!isSamePage && !confirmedNavigation && this.getChangedSettings().length > 0) {
      this.showModal(nextLocation)
      return false // disallow navigation
    }
    return true // allow navigation
  }

  handleConfirmNavigationClick = () => this.closeModal(() => {
    const { history } = this.props
    const { nextLocation } = this.state
    if (nextLocation) {
      this.setState({
        confirmedNavigation: true,
      }, () => {
        history.push(nextLocation.pathname)
      })
    }
  })

  onChange = (setting, engine, value) => this.setState((prevState) => {
    const key = getFieldKey(setting, engine)
    const { [key]: _, ...drafts } = prevState.drafts
    if (value !== getSavedValues(setting)[engine]) {
      drafts[key] = value
    }
    return { drafts, saveFailed: false }
  })

  onSubmit = () => {
    const { dispatch, setting: { data } } = this.props
    dispatch({
      type: 'setting/update',
      payload: getChangedPayload(data, this.state.drafts),
    })
  }

  onTabChange = (tab) => {
    const { history, location } = this.props
    history.replace({ pathname: location.pathname, search: queryString.stringify({ tab }) })
  }

  render() {
    const { setting, loading, location } = this.props
    const { drafts, modalVisible, saveFailed } = this.state
    const { data, saving } = setting

    const settingFormProps = {
      activeTab: queryString.parse(location.search).tab,
      data,
      drafts,
      saving,
      saveFailed,
      loading,
      onChange: this.onChange,
      onDiscard: () => this.setState({ drafts: {}, saveFailed: false }),
      onSubmit: this.onSubmit,
      onTabChange: this.onTabChange,
    }

    return (
      <div className="content-inner" style={{ overflow: 'hidden', padding: 0 }}>
        <SettingForm {...settingFormProps} />
        <Prompt
          when
          message={this.handleBlockedNavigation}
        />
        {modalVisible && (
          <LeaveSettingsModal
            visible={modalVisible}
            onCancel={() => this.closeModal()}
            onOk={this.handleConfirmNavigationClick}
            changedSettings={this.getChangedSettings().reduce((result, item) => ({
              ...result,
              [item.definition.displayName]: formatValues(item, getCurrentValues(item, drafts), getChangedEngines(item, drafts)),
            }), {})}
          />
        )}
      </div>
    )
  }
}

Setting.propTypes = {
  setting: PropTypes.object,
  dispatch: PropTypes.func,
  loading: PropTypes.bool,
  history: PropTypes.object,
  location: PropTypes.object,
}

export default connect(({ setting, loading }) => ({ setting, loading: loading.models.setting }))(Setting)
