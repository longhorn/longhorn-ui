import React from 'react'
import PropTypes from 'prop-types'
import { Button, Empty, Icon, Input, Spin } from 'antd'
import styles from './setting.less'
import { classnames } from '../../utils'
import DangerZoneNotice from './DangerZoneNotice'
import ReviewSettingsModal from './ReviewSettingsModal'
import SettingItem from './SettingItem'
import { getTabs } from './settingCategories'
import { getSettingError, isChanged } from './settingValues'

const plural = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`

class SettingForm extends React.Component {
  // A search covers all tabs, until the user selects a tab to see only the matches of that tab.
  state = { keyword: '', searchInTab: false, reviewVisible: false }

  contentRef = React.createRef()

  componentDidUpdate(prevProps, prevState) {
    const changed = prevProps.activeTab !== this.props.activeTab || prevState.searchInTab !== this.state.searchInTab
    if (changed && this.contentRef.current) {
      this.contentRef.current.scrollTop = 0
    }
    const item = this.settingToShow && this.contentRef.current?.querySelector(`[data-setting="${this.settingToShow}"]`)
    if (item) {
      item.scrollIntoView({ block: 'center' })
      this.settingToShow = null
    }
  }

  onTabClick = (key) => {
    this.setState(({ keyword }) => ({ searchInTab: keyword.trim() !== '' }))
    this.props.onTabChange(key)
  }

  // The box searches all settings, so a changed keyword searches in all tabs again.
  onKeywordChange = keyword => this.setState({ keyword, searchInTab: false })

  // Ends the search and goes to a changed setting that the search hid.
  showChange = (tabs, setting) => {
    this.settingToShow = setting.name
    this.setState({ keyword: '', searchInTab: false })
    this.props.onTabChange(tabs.find(tab => tab.settings.includes(setting)).key)
  }

  onSave = () => {
    this.setState({ reviewVisible: false })
    this.props.onSubmit()
  }

  isMatched = ({ definition, name }) => {
    const text = `${definition.displayName} ${name} ${definition.description}`.toLowerCase()
    return this.state.keyword.toLowerCase().split(/\s+/).every(word => text.includes(word))
  }

  renderToolbar() {
    return (
      <div className={styles.toolbar}>
        <Input
          allowClear
          aria-label="Search all settings"
          placeholder="Search all settings by name, ID or description"
          prefix={<Icon type="search" />}
          value={this.state.keyword}
          onChange={e => this.onKeywordChange(e.target.value)}
        />
      </div>
    )
  }

  renderNav(tabs, activeTab, isFiltering) {
    const { drafts } = this.props
    const inAllTabs = isFiltering && !this.state.searchInTab
    return (
      <nav className={styles.nav} aria-label="Setting categories">
        {tabs.map((tab) => {
          const active = !inAllTabs && tab === activeTab
          const { settings } = tab
          return (
            <button key={tab.key} type="button" className={classnames(styles.tab, { [styles.active]: active })} aria-current={active ? 'page' : undefined} onClick={() => this.onTabClick(tab.key)}>
              <span>{tab.name}</span>
              {settings.some(s => isChanged(s, drafts)) && <span className={styles.changedDot} role="img" aria-label="Has unsaved changes" title="Has unsaved changes" />}
              {isFiltering && <span className={styles.count}>{settings.filter(this.isMatched).length}</span>}
            </button>
          )
        })}
      </nav>
    )
  }

  renderFooter(changedSettings) {
    const { drafts, saving, saveFailed, onDiscard } = this.props
    const count = changedSettings.length
    const invalid = changedSettings.filter(setting => getSettingError(setting, drafts))
    const names = list => list.map(setting => setting.definition.displayName).join(', ')
    let status = 'No unsaved changes'
    if (invalid.length > 0) {
      status = `Fix before you save: ${names(invalid)}`
    } else if (count > 0) {
      status = saveFailed ? `Not saved: ${names(changedSettings)}` : plural(count, 'unsaved change')
    }
    return (
      <div className={styles.footer}>
        <span role="status" className={classnames(styles.status, { [styles.danger]: invalid.length > 0 || (count > 0 && saveFailed) })}>{status}</span>
        <Button disabled={count === 0 || saving} onClick={onDiscard}>Discard</Button>
        <Button type="primary" disabled={count === 0 || invalid.length > 0} loading={saving} onClick={() => this.setState({ reviewVisible: true })}>Review and Save</Button>
      </div>
    )
  }

  render() {
    const { data, drafts, saving, loading, onChange } = this.props
    const { keyword, searchInTab, reviewVisible } = this.state
    const tabs = getTabs(data)
    const settings = tabs.flatMap(tab => tab.settings)
    const activeTab = tabs.find(tab => tab.key === this.props.activeTab) || tabs[0]
    const isFiltering = keyword.trim() !== ''
    const inAllTabs = isFiltering && !searchInTab
    const changedSettings = settings.filter(setting => isChanged(setting, drafts))
    const sections = (inAllTabs ? tabs : [activeTab])
      .filter(Boolean)
      .map(tab => ({ ...tab, settings: tab.settings.filter(this.isMatched) }))
      .filter(section => section.settings.length > 0)
    const matchedCount = sections.reduce((count, section) => count + section.settings.length, 0)
    // The footer and the tabs still count these changes, so the user has to be able to get to them.
    const hiddenChanges = isFiltering ? changedSettings.filter(setting => !this.isMatched(setting)) : []

    return (
      <Spin spinning={saving || (loading && data.length === 0)} wrapperClassName={styles.spin}>
        <div className={styles.wrapper}>
          {this.renderToolbar()}
          <div className={styles.body}>
            {this.renderNav(tabs, activeTab, isFiltering)}
            <div className={styles.content} ref={this.contentRef}>
              <h2>{inAllTabs ? 'Matching Settings' : activeTab?.name}</h2>
              {inAllTabs && <div className={styles.result}>{plural(matchedCount, 'setting')} in all tabs</div>}
              {isFiltering && searchInTab && (
                <div className={styles.result}>
                  {plural(matchedCount, 'matching setting')} in this tab
                  <Button type="link" size="small" onClick={() => this.setState({ searchInTab: false })}>Show all tabs</Button>
                </div>
              )}
              {hiddenChanges.length > 0 && (
                <div className={classnames(styles.result, styles.hiddenChanges)}>
                  The search hides {plural(hiddenChanges.length, 'unsaved change')}
                  <Button type="link" size="small" onClick={() => this.showChange(tabs, hiddenChanges[0])}>Clear search</Button>
                </div>
              )}
              {sections.map(section => (
                <section key={section.key} className={styles.section}>
                  {/* Above the card, because the notice is about all Danger Zone settings and not about the first one. */}
                  {section.dangerZone && <DangerZoneNotice />}
                  <div className={classnames(styles.card, { [styles.dangerZone]: section.dangerZone })}>
                    {inAllTabs && <h3>{section.name}</h3>}
                    {section.settings.map(setting => <SettingItem key={setting.name} setting={setting} drafts={drafts} onChange={onChange} />)}
                  </div>
                </section>
              ))}
              {data.length > 0 && sections.length === 0 && <Empty description="No settings match" />}
            </div>
          </div>
          {this.renderFooter(changedSettings)}
        </div>
        {reviewVisible && (
          <ReviewSettingsModal settings={changedSettings} drafts={drafts} onCancel={() => this.setState({ reviewVisible: false })} onOk={this.onSave} />
        )}
      </Spin>
    )
  }
}

SettingForm.propTypes = {
  activeTab: PropTypes.string,
  data: PropTypes.array,
  drafts: PropTypes.object,
  saving: PropTypes.bool,
  saveFailed: PropTypes.bool,
  loading: PropTypes.bool,
  onChange: PropTypes.func,
  onDiscard: PropTypes.func,
  onSubmit: PropTypes.func,
  onTabChange: PropTypes.func,
}

export default SettingForm
