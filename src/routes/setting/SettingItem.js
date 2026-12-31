import React from 'react'
import PropTypes from 'prop-types'
import ReactMarkdown from 'react-markdown/with-html'
import { Button, Input, InputNumber, Radio, Select, Tooltip } from 'antd'
import styles from './setting.less'
import { classnames } from '../../utils'
import { isDangerZone } from './settingCategories'
import {
  formatValue, formatValues, getChangedEngines, getCurrentValues, getDefaultValues, getEngineName,
  getSavedValues, getSettingError, isCustomized,
} from './settingValues'

const { Option } = Select

// No int setting of Longhorn takes a negative value, so the input accepts digits only.
const limitNumber = value => String(value ?? '').replace(/[^\d]/g, '')

const renderInput = (setting, value, label, onChange) => {
  const { definition } = setting
  if (definition.readOnly) {
    return <span className={styles.readOnly}>{value || 'Not available'}</span>
  }
  if (definition.options) {
    return (
      <Select aria-label={label} className={styles.input} value={value} onChange={onChange} getPopupContainer={node => node.parentElement}>
        {definition.options.map(option => <Option key={option} value={String(option)}>{String(option)}</Option>)}
      </Select>
    )
  }
  switch (definition.type) {
    case 'bool': {
      // Two buttons as wide as the other inputs: both values are in view, and one click selects one.
      // A saved value that is no bool gets a button of its own, so that the page does not take it for false.
      const options = ['true', 'false', value].filter((option, index, all) => option !== '' && all.indexOf(option) === index)
      return (
        <div role="radiogroup" aria-label={label} className={styles.input}>
          <Radio.Group className={styles.segments} value={value} onChange={e => onChange(e.target.value)}>
            {options.map(option => <Radio.Button key={option} value={option}>{formatValue(setting, option)}</Radio.Button>)}
          </Radio.Group>
        </div>
      )
    }
    case 'int':
      return <InputNumber aria-label={label} className={styles.input} parser={limitNumber} value={value} onChange={v => onChange(String(v ?? ''))} />
    default:
      return <Input aria-label={label} className={styles.input} placeholder="Not set" value={value} onChange={e => onChange(e.target.value)} />
  }
}

class SettingItem extends React.Component {
  restore = (values) => {
    const { setting, onChange } = this.props
    Object.keys(values).forEach(engine => onChange(setting, engine, values[engine]))
  }

  render() {
    const { setting, drafts, onChange } = this.props
    const { definition } = setting
    const values = getCurrentValues(setting, drafts)
    const saved = getSavedValues(setting)
    const defaults = getDefaultValues(setting)
    const changedEngines = getChangedEngines(setting, drafts)
    const changed = changedEngines.length > 0
    const error = getSettingError(setting, drafts)

    return (
      <div className={classnames(styles.item, { [styles.changed]: changed })} data-setting={setting.name}>
        <div className={styles.itemInfo}>
          <div className={styles.itemName}>
            {/* The name takes the focus, so that a keyboard user can also see the tooltip with the setting ID. */}
            {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
            <Tooltip title={setting.name} placement="topLeft" trigger={['hover', 'focus']} overlayStyle={{ maxWidth: 'none' }}><span tabIndex={0}>{definition.displayName}</span></Tooltip>
          </div>
          <ReactMarkdown className={styles.description} source={definition.description} />
        </div>
        <div className={styles.itemValue}>
          {Object.keys(values).map(engine => (
            <div key={engine} className={styles.field}>
              {engine && <span className={styles.engine}>{getEngineName(engine)}</span>}
              {renderInput(setting, values[engine], `${definition.displayName} ${getEngineName(engine)}`.trim(), value => onChange(setting, engine, value))}
            </div>
          ))}
          {error && <div className={styles.error} role="alert">{error}</div>}
          {changed && (
            <div className={styles.hint}>
              Unsaved. Was: {formatValues(setting, saved, changedEngines)}
              <Button type="link" size="small" onClick={() => this.restore(saved)}>Undo</Button>
            </div>
          )}
          {!changed && isDangerZone(setting) && setting.applied === false && (
            <div className={styles.pending}>Saved, but not applied yet.</div>
          )}
          {/* Not for a setting that is saved with its default, because Undo already restores that one. */}
          {isCustomized(setting) && isCustomized(setting, drafts) && (
            <div className={styles.hint}>
              Default: {formatValues(setting, defaults)}
              <Button type="link" size="small" onClick={() => this.restore(defaults)}>Reset to default</Button>
            </div>
          )}
        </div>
      </div>
    )
  }
}

SettingItem.propTypes = {
  setting: PropTypes.object.isRequired,
  drafts: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
}

export default SettingItem
