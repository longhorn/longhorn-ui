import React from 'react'
import PropTypes from 'prop-types'
import { Modal } from 'antd'
import styles from './setting.less'
import { getDangerZoneEffect, isDangerZone } from './settingCategories'
import { formatValues, getChangedEngines, getCurrentValues, getSavedValues } from './settingValues'

const modal = ({ settings, drafts, onCancel, onOk }) => {
  const count = `${settings.length} ${settings.length === 1 ? 'Change' : 'Changes'}`
  const groups = [
    { name: 'Danger Zone', danger: true, settings: settings.filter(isDangerZone) },
    { name: 'Other Changes', settings: settings.filter(s => !isDangerZone(s)) },
  ].filter(group => group.settings.length > 0)

  // This is not a ModalBlur, because that one confirms on Enter even when Cancel has the focus.
  return (
    <Modal visible width={720} title={`Review ${count}`} okText={`Save ${count}`} cancelText="Keep Editing" onCancel={onCancel} onOk={onOk}>
      <div className={styles.review}>
        {groups.map(group => (
          <div key={group.name}>
            <h3 className={group.danger ? styles.danger : ''}>{group.name}</h3>
            {group.settings.map((setting) => {
              const engines = getChangedEngines(setting, drafts)
              const effect = getDangerZoneEffect(setting)
              return (
                <div key={setting.name} className={styles.reviewItem}>
                  <div className={styles.itemName}>{setting.definition.displayName}</div>
                  <div>
                    <del>{formatValues(setting, getSavedValues(setting), engines)}</del>
                    {' → '}
                    <span>{formatValues(setting, getCurrentValues(setting, drafts), engines)}</span>
                  </div>
                  {effect && <div className={styles.danger}>{effect}</div>}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </Modal>
  )
}

modal.propTypes = {
  settings: PropTypes.array.isRequired,
  drafts: PropTypes.object.isRequired,
  onCancel: PropTypes.func.isRequired,
  onOk: PropTypes.func.isRequired,
}

export default modal
