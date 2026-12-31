import React from 'react'
import { Alert } from 'antd'
import styles from './setting.less'
import { LH_UI_VERSION } from '../../utils/constants'

// One notice for all Danger Zone settings. What a single setting does when it changes is in the Longhorn documentation,
// so this page keeps no list of its own that has to follow the manager.
const DangerZoneNotice = () => (
  <Alert
    className={styles.notice}
    type="error"
    message={(
      <span>
        Some <a target="_blank" rel="noopener noreferrer" href={`https://longhorn.io/docs/${LH_UI_VERSION}/references/settings/#danger-zone`}>Danger Zone settings</a> are
        not immediately applied when one or more volumes are still attached. Ensure that all volumes are detached before configuring the settings.
      </span>
    )}
  />
)

export default DangerZoneNotice
