import React from 'react'
import PropTypes from 'prop-types'
import { connect } from 'dva'
import { Button } from 'antd'
import { SearchBar } from '../../components/index'
import CreateSnapshotGroupModal from './CreateSnapshotGroupModal'
import SnapshotGroupList from './SnapshotGroupList'
import SnapshotGroupBulkActions from './SnapshotGroupBulkActions'
import C from '../../utils/constants'
import { searchList } from '../../utils/search'
import { snapshotGroupSearch } from './search'

class SnapshotGroup extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      height: 300,
      createItem: {},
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
    const table = document.getElementById('snapshotGroupTable')
    if (table) {
      this.setState({ height: table.offsetHeight - C.ContainerMarginHeight })
    }
  }

  handleCreateOpen = (createItem = {}) => {
    this.setState({ createItem })
    this.props.dispatch({ type: 'snapshotGroup/showCreateModal' })
  }

  render() {
    const { dispatch, loading, location, snapshotGroup, volume } = this.props
    const {
      data, selectedRows, createModalVisible, createModalKey, createModalError, previewData, previewLoading,
    } = snapshotGroup
    const { results: listData, searchBarProps } = searchList(snapshotGroupSearch, data, {
      location,
      dispatch,
      clearSelection: () => dispatch({ type: 'snapshotGroup/clearSelection' }),
    })
    const volumeOptions = (volume?.data || []).map(item => item.name)

    const listProps = {
      dataSource: listData,
      height: this.state.height,
      loading,
      rowSelection: {
        selectedRowKeys: selectedRows.map(item => item.name),
        onChange(_, records) {
          dispatch({ type: 'snapshotGroup/changeSelection', payload: { selectedRows: records } })
        },
      },
      deleteSnapshotGroup: (record) => {
        dispatch({ type: 'snapshotGroup/delete', payload: record })
      },
      recreateSnapshotGroup: (record) => {
        this.handleCreateOpen({
          name: '',
          volumes: record.spec?.volumes || record.volumes,
          volumeSelector: record.spec?.volumeSelector || record.volumeSelector,
          labels: record.spec?.labels || record.labels,
          deadlineSeconds: record.spec?.deadlineSeconds || record.deadlineSeconds,
        })
      },
    }

    const createModalProps = {
      key: createModalKey,
      item: this.state.createItem,
      visible: createModalVisible,
      volumeOptions,
      previewData,
      previewLoading,
      errorMessage: createModalError,
      onCancel() {
        dispatch({ type: 'snapshotGroup/hideCreateModal' })
      },
      onOk(payload) {
        dispatch({ type: 'snapshotGroup/create', payload })
      },
      onPreview(payload) {
        dispatch({ type: 'snapshotGroup/preview', payload })
      },
      onClearPreview() {
        dispatch({ type: 'snapshotGroup/setPreviewData', payload: [] })
      },
    }

    const bulkActionsProps = {
      selectedRows,
      bulkDeleteSnapshotGroups(records) {
        dispatch({ type: 'snapshotGroup/bulkDelete', payload: records })
      },
    }

    return (
      <div className="content-inner" style={{ display: 'flex', flexDirection: 'column', overflow: 'visible !important' }}>
        <SearchBar {...searchBarProps}>
          <SnapshotGroupBulkActions {...bulkActionsProps} />
        </SearchBar>
        <Button className="out-container-button" size="large" type="primary" disabled={loading} onClick={() => this.handleCreateOpen({})}>
          Create Snapshot Group
        </Button>
        <SnapshotGroupList {...listProps} />
        {createModalVisible && <CreateSnapshotGroupModal {...createModalProps} />}
      </div>
    )
  }
}

SnapshotGroup.propTypes = {
  dispatch: PropTypes.func,
  loading: PropTypes.bool,
  location: PropTypes.object,
  snapshotGroup: PropTypes.object,
  volume: PropTypes.object,
}

export default connect(({ snapshotGroup, volume, loading }) => ({
  snapshotGroup,
  volume,
  loading: loading.models.snapshotGroup,
}))(SnapshotGroup)
