import React, { useEffect, useRef, useState } from 'react'
import { findDOMNode } from 'react-dom'
import PropTypes from 'prop-types'
import { Dropdown, Menu, Tooltip } from 'antd'
import { groupActions } from '../helper/actionGroups'
import style from './VolumeActionDropdown.less'

const renderItem = (item, className) => (
  <Menu.Item key={item.key} disabled={!!item.disabled} className={className}>
    <Tooltip title={item.tooltip || ''} placement="left"><div>{item.name}</div></Tooltip>
  </Menu.Item>
)

function VolumeActionDropdown({ actions, onMenuClick, disabled, children }) {
  const [visible, setVisible] = useState(false)
  const wrapperRef = useRef(null)
  const menuRef = useRef(null)
  const isOpen = visible && !disabled

  // Forget the open state once disabled, otherwise the menu pops up again on the next selection
  useEffect(() => {
    if (disabled) setVisible(false)
  }, [disabled])

  // The menu handles arrow keys and Enter itself, but only while it has the focus
  useEffect(() => {
    if (!isOpen) return undefined
    const timer = setTimeout(() => {
      // eslint-disable-next-line react/no-find-dom-node
      const node = menuRef.current && findDOMNode(menuRef.current)
      if (node) node.focus({ preventScroll: true })
    }, 0)
    return () => clearTimeout(timer)
  }, [isOpen])

  const onKeyDown = (e) => {
    if (!isOpen || (e.key !== 'Escape' && e.key !== 'Tab')) return
    e.preventDefault()
    setVisible(false)
    const trigger = wrapperRef.current && wrapperRef.current.querySelector('button')
    if (trigger) trigger.focus()
  }

  // rc-menu toggles the parent submenu on Enter instead of running the highlighted item in it
  const onKeyDownCapture = (e) => {
    if (!isOpen || e.key !== 'Enter' || e.currentTarget.contains(e.target)) return
    const active = Array.from(document.querySelectorAll('.ant-dropdown-menu-item-active')).find(node => node.offsetParent !== null)
    if (!active) return
    e.preventDefault()
    e.stopPropagation()
    active.click()
  }

  // React bubbles clicks inside the popup to the table row, which would change the row selection
  const onClick = (e) => {
    if (!e.currentTarget.contains(e.target)) e.stopPropagation()
  }

  const { common, groups, ungrouped, danger } = groupActions(actions)
  const menu = (
    <Menu
      ref={menuRef}
      className={style.menu}
      onClick={(e) => {
        setVisible(false)
        onMenuClick(e)
      }}
    >
      {common.map(item => renderItem(item))}
      {common.length > 0 && groups.length > 0 && <Menu.Divider />}
      {groups.map(group => (
        <Menu.SubMenu key={`group-${group.title}`} title={group.title}>
          {group.items.map(item => renderItem(item))}
        </Menu.SubMenu>
      ))}
      {ungrouped.length > 0 && <Menu.Divider />}
      {ungrouped.map(item => renderItem(item))}
      {danger.length > 0 && <Menu.Divider />}
      {danger.map(item => renderItem(item, item.disabled ? '' : style.danger))}
    </Menu>
  )

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
    <span ref={wrapperRef} onKeyDownCapture={onKeyDownCapture} onKeyDown={onKeyDown} onClick={onClick}>
      <Dropdown overlay={menu} trigger={['click']} placement="bottomLeft" disabled={disabled} visible={isOpen} onVisibleChange={setVisible}>
        {children}
      </Dropdown>
    </span>
  )
}

VolumeActionDropdown.propTypes = {
  actions: PropTypes.array.isRequired,
  onMenuClick: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  children: PropTypes.element.isRequired,
}

export default VolumeActionDropdown
