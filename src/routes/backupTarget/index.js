import React from 'react'
import PropTypes from 'prop-types'
import { connect } from 'dva'
import { SearchBar } from '../../components/index'
import { Button } from 'antd'
import CreateBackupTargetModal from './CreateBackupTargetModal'
import EditBackupTargetModal from './EditBackupTargetModal'
import BackupTargetList from './BackupTargetList'
import BackupTargetBulkActions from './BackupTargetBulkActions'
import { timeDurationStrToInt } from '../../utils/formatter'
import C from '../../utils/constants'
import { searchList } from '../../utils/search'
import { backupTargetSearch } from './search'

class BackupTarget extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      height: 300,
      createBackupTargetModalVisible: false,
      editBackupTargetModalVisible: false,
      selectedEditRow: {},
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
    const table = document.getElementById('backupTargetTable')
    if (table) {
      const height = table.offsetHeight - C.ContainerMarginHeight
      this.setState({
        height,
      })
    }
  }

  handleEditClick = (record) => {
    this.setState({
      ...this.state,
      selectedEditRow: record,
      editBackupTargetModalVisible: true,
    })
  }

  handleEditModalClose = () => {
    this.setState({ ...this.state, editBackupTargetModalVisible: false })
  }


  handleCreateModalClose = () => {
    this.setState({ ...this.state, createBackupTargetModalVisible: false })
  }

  handleCreateModalOpen = () => {
    this.setState({ ...this.state, createBackupTargetModalVisible: true })
  }

  render() {
    const { dispatch, loading, location } = this.props
    const { createBackupTargetModalVisible, editBackupTargetModalVisible, selectedEditRow } = this.state
    const { data, selectedRows } = this.props.backupTarget
    const { results: backupTargetData, searchBarProps } = searchList(backupTargetSearch, data, {
      location,
      dispatch,
      clearSelection: () => dispatch({ type: 'backupTarget/clearSelection' }),
    })

    const backupTargetListProps = {
      dataSource: backupTargetData,
      height: this.state.height,
      loading,
      rowSelection: {
        selectedRowKeys: selectedRows.map(item => item.id),
        onChange(_, records) {
          dispatch({
            type: 'backupTarget/changeSelection',
            payload: {
              selectedRows: records,
            },
          })
        },
      },
      deleteBackupTarget: (record) => {
        dispatch({
          type: 'backupTarget/delete',
          payload: record,
        })
      },
      editBackupTarget: (record) => {
        this.handleEditClick(record)
      },
    }

    const createBackupTargetModalProps = {
      item: {
        name: '',
        backupTargetURL: '',
        credentialSecret: '',
        pollInterval: 300,
        readOnly: false,
        default: false,
      },
      allBackupTargetsName: data.map(item => item.name),
      visible: createBackupTargetModalVisible,
      onOk: (newBackupTarget) => {
        dispatch({
          type: 'backupTarget/create',
          payload: newBackupTarget,
        })
        this.handleCreateModalClose()
      },
      onCancel: () => this.handleCreateModalClose(),
    }

    const editBackupTargetModalProps = {
      item: {
        ...selectedEditRow,
        pollInterval: timeDurationStrToInt(selectedEditRow.pollInterval),
      },
      visible: editBackupTargetModalVisible,
      onOk: (updatedBackupTarget) => {
        dispatch({
          type: 'backupTarget/edit',
          payload: updatedBackupTarget,
        })
        this.handleEditModalClose()
      },
      onCancel: () => this.handleEditModalClose(),
    }

    const backupTargetBulkActionsProps = {
      selectedRows,
      bulkDeleteBackupTargets(records) {
        dispatch({
          type: 'backupTarget/bulkDelete',
          payload: records,
        })
      },
    }

    return (
      <div className="content-inner" style={{ display: 'flex', flexDirection: 'column', overflow: 'visible !important' }}>
        <SearchBar {...searchBarProps}>
          <BackupTargetBulkActions {...backupTargetBulkActionsProps} />
        </SearchBar>
        <Button className="out-container-button" size="large" type="primary" disabled={loading} onClick={() => this.handleCreateModalOpen()}>
          Create Backup Target
        </Button>
        <BackupTargetList {...backupTargetListProps} />
        {createBackupTargetModalVisible && <CreateBackupTargetModal {...createBackupTargetModalProps} />}
        {editBackupTargetModalVisible && <EditBackupTargetModal {...editBackupTargetModalProps} />}
      </div>
    )
  }
}

BackupTarget.propTypes = {
  app: PropTypes.object,
  backupTarget: PropTypes.object,
  loading: PropTypes.bool,
  location: PropTypes.object,
  dispatch: PropTypes.func,
}

export default connect(({ app, backupTarget, loading }) => ({ app, backupTarget, loading: loading.models.backupTarget }))(BackupTarget)
