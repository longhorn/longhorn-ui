import React from 'react'
import PropTypes from 'prop-types'
import queryString from 'query-string'
import { connect } from 'dva'
import { message } from 'antd'
import SettingForm from './setting'
import LeaveSettingsModal from './LeaveSettingsModal'
import { Prompt } from 'dva/router'
import { formatValues, getChangedEngines, getChangedPayload, getCurrentValues, getFieldKey, getSavedValues, getUnsavedDrafts, isChanged } from './settingValues'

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
    this.submittedDrafts = {}
  }

  componentDidUpdate(prevProps) {
    const { setting } = this.props
    if (prevProps.setting.saving && !setting.saving) {
      this.handleSaved()
    }
  }

  handleSaved = () => {
    const { setting: { data, failedNames } } = this.props
    if (failedNames.length === 0) {
      message.success('Settings saved')
    }
    this.setState(({ drafts }) => ({
      saveFailed: failedNames.length > 0,
      drafts: getUnsavedDrafts(data, drafts, this.submittedDrafts, failedNames),
    }))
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
    // While it is saving, a draft that equals the saved value is kept as well: the save may change that value.
    if (this.props.setting.saving || value !== getSavedValues(setting)[engine]) {
      drafts[key] = value
    }
    return { drafts, saveFailed: false }
  })

  onSubmit = () => {
    const { dispatch, setting: { data } } = this.props
    // The inputs still take keyboard input while it is saving, so remember which drafts this save sends.
    this.submittedDrafts = this.state.drafts
    dispatch({
      type: 'setting/update',
      payload: getChangedPayload(data, this.submittedDrafts),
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
