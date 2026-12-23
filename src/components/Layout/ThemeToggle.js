import React, { useState } from 'react'
import { Icon } from 'antd'
import store from '../../utils/store'
import styles from './Header.less'

// index.ejs sets data-theme before the app loads, so the page itself holds the current theme.
function ThemeToggle() {
  const root = document.documentElement
  const [theme, setTheme] = useState(root.getAttribute('data-theme'))
  const next = theme === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${next} theme`

  const onClick = () => {
    root.setAttribute('data-theme', next)
    store.set('theme', next)
    setTheme(next)
  }

  return (
    <button type="button" className={styles.themeToggle} onClick={onClick} title={label} aria-label={label}>
      <Icon type="bulb" theme={theme === 'dark' ? 'filled' : 'outlined'} />
    </button>
  )
}

export default ThemeToggle
