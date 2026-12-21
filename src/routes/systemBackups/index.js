import React from 'react'
import { connect } from 'dva'
import { Icon } from 'antd'
import PropTypes from 'prop-types'
import SystemBackupsList from './systemBackupsList'
import SystemRestoresList from './systemRestoresList'
import SystemBackupsBulkAction from './systemBackupsBulkActions'
import SystemRestoresBulkAction from './systemRestoresBulkActions'
import style from './systemBackups.less'
import C from '../../utils/constants'
import CreateSystemBackup from './createSystemBackup'
import CreateSystemRestore from './createSystemRestore'
import { SearchBar } from '../../components/index'
import { searchList } from '../../utils/search'
import { systemBackupSearch, systemRestoreSearch } from './search'

class SystemBackups extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      systemBackupsHeight: 330,
      systemRestoresHeight: 300,
      selectedSystemBackupsRows: [],
      selectedSystemRestoresRows: [],
      createSystemBackupVisible: false,
      createSystemRestoreVisible: false,
      bulkCreateSystemRestore: false,
      createSystemBackupKey: Math.random(),
      createSystemRestoreKey: Math.random(),
    }
  }

  componentDidMount() {
    this.onResize()
    window.addEventListener('resize', this.onResize)
  }

  componentWillUnmount() {
    window.removeEventListener('resize', this.onResize)
  }

  onResize = () => {
    const systemBackupsHeight = document.getElementById('systemBackupsTable').offsetHeight - C.ContainerMarginHeight - 60
    const systemRestoresHeight = document.getElementById('systemRestoresTable').offsetHeight - C.ContainerMarginHeight + 5
    this.setState({
      ...this.state,
      systemBackupsHeight,
      systemRestoresHeight,
    })
  }

  render() {
    const { loading, dispatch, location } = this.props
    const me = this
    const { systemBackupsData, systemRestoresData } = this.props.systemBackups
    const systemBackupsSearch = searchList(systemBackupSearch, systemBackupsData, {
      location,
      dispatch,
      clearSelection: () => this.setState({ selectedSystemBackupsRows: [] }),
    })
    const systemRestoresSearch = searchList(systemRestoreSearch, systemRestoresData, {
      location,
      dispatch,
      param: 'restore-q',
      clearSelection: () => this.setState({ selectedSystemRestoresRows: [] }),
    })

    const systemBackupsListProps = {
      dataSource: systemBackupsSearch.results,
      rowSelection: {
        selectedRowKeys: this.state.selectedSystemBackupsRows.map(item => item.id),
        onChange(_, records) {
          me.setState({
            ...me.state,
            selectedSystemBackupsRows: records,
          })
        },
      },
      height: this.state.systemBackupsHeight,
      loading,
      deleteSystemBackup(record) {
        dispatch({
          type: 'systemBackups/deleteSystemBackup',
          payload: record,
        })
      },
      createSystemRestore(record) {
        me.setState({
          ...me.state,
          createSystemRestoreVisible: true,
          bulkCreateSystemRestore: false,
          selectedSystemBackup: record,
        })
      },
    }

    const systemRestoresListProps = {
      dataSource: systemRestoresSearch.results,
      rowSelection: {
        selectedRowKeys: this.state.selectedSystemRestoresRows.map(item => item.id),
        onChange(_, records) {
          me.setState({
            ...me.state,
            selectedSystemRestoresRows: records,
          })
        },
      },
      height: this.state.systemRestoresHeight,
      loading,
      deleteSystemRestore(record) {
        dispatch({
          type: 'systemBackups/deleteSystemRestore',
          payload: record,
        })
      },
    }

    const SystemBackupsBulkActionProps = {
      selectedRows: this.state.selectedSystemBackupsRows,
      backupProps: this.props.backup,
      backupTarget: this.props.backupTarget,
      deleteSystemBackups() {
        dispatch({
          type: 'systemBackups/bulkDeleteSystemBackup',
          payload: { selectedRows: me.state.selectedSystemBackupsRows },
        })
      },
      createSystemBackup() {
        me.setState({
          ...me.state,
          createSystemBackupVisible: true,
        })
      },
    }

    const SystemRestoresBulkActionProps = {
      selectedRows: this.state.selectedSystemRestoresRows,
      deleteSystemRestores() {
        dispatch({
          type: 'systemBackups/bulkDeleteSystemRestore',
          payload: { selectedRows: me.state.selectedSystemRestoresRows },
        })
      },
    }

    const createSystemBackupModalProps = {
      item: {
        name: '',
      },
      visible: this.state.createSystemBackupVisible,
      onOk(newSystemBackup) {
        dispatch({
          type: 'systemBackups/createSystemBackup',
          payload: newSystemBackup,
          callback: () => {
            me.setState({
              ...me.state,
              createSystemBackupVisible: false,
            })
          },
        })
      },
      onCancel() {
        me.setState({
          ...me.state,
          createSystemBackupVisible: false,
        })
      },
    }

    let createSystemRestoreParams = {
      name: '',
      version: this.state.selectedSystemBackup?.version,
      systemBackup: this.state.selectedSystemBackup?.name,
    }

    if (this.state.bulkCreateSystemRestore) {
      createSystemRestoreParams = {
        name: '',
        version: this.state.selectedSystemBackupsRows?.length === 1 ? this.state.selectedSystemBackupsRows[0].version : '',
        systemBackup: this.state.selectedSystemBackupsRows?.length === 1 ? this.state.selectedSystemBackupsRows[0].name : '',
      }
    }

    const createSystemRestoreModalProps = {
      item: createSystemRestoreParams,
      visible: this.state.createSystemRestoreVisible,
      onOk(newSystemRestore) {
        dispatch({
          type: 'systemBackups/createSystemRestore',
          payload: newSystemRestore,
          callback: () => {
            me.setState({
              ...me.state,
              createSystemRestoreVisible: false,
              bulkCreateSystemRestore: false,
            })
          },
        })
      },
      onCancel() {
        me.setState({
          ...me.state,
          createSystemRestoreVisible: false,
          bulkCreateSystemRestore: false,
        })
      },
    }

    return (
      <div className="content-inner" style={{ display: 'flex', padding: 0, flexDirection: 'column', overflow: 'visible !important' }}>
        <div id="systemBackupsTable" style={{ height: '43%', padding: '8px 12px 0px' }}>
          <SearchBar {...systemBackupsSearch.searchBarProps}>
            <SystemBackupsBulkAction {...SystemBackupsBulkActionProps} />
          </SearchBar>
          <SystemBackupsList {...systemBackupsListProps} />
        </div>
        <div className={style.systemRestores}>
          <Icon type="file-done" />
          <span style={{ marginLeft: '4px' }}>System Restore</span>
        </div>
        <div id="systemRestoresTable" style={{ height: '43%', padding: '8px 12px 0px' }}>
          <SearchBar {...systemRestoresSearch.searchBarProps}>
            <SystemRestoresBulkAction {...SystemRestoresBulkActionProps} />
          </SearchBar>
          <SystemRestoresList {...systemRestoresListProps} />
        </div>
        { this.state.createSystemBackupVisible && <CreateSystemBackup {...createSystemBackupModalProps} key={this.state.createSystemBackupKey} />}
        { this.state.createSystemRestoreVisible && <CreateSystemRestore {...createSystemRestoreModalProps} key={this.state.createSystemRestoreKey} />}
      </div>
    )
  }
}

SystemBackups.propTypes = {
  loading: PropTypes.bool,
  dispatch: PropTypes.func,
  systemBackups: PropTypes.object,
  backup: PropTypes.object,
  location: PropTypes.object,
  backupTarget: PropTypes.object,
}

export default connect(({ systemBackups, backup, loading, backupTarget }) => ({ systemBackups, backup, backupTarget, loading: loading.models.systemBackups }))(SystemBackups)
