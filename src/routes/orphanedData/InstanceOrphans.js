import React from 'react'
import PropTypes from 'prop-types'
import { connect } from 'dva'
import { SearchBar } from '../../components/index'
import InstanceOrphansList from './InstanceOrphansList'
import OrphanedDataBulkActions from './OrphanedDataBulkActions'
import C from '../../utils/constants'
import { searchList } from '../../utils/search'
import { instanceOrphanSearch } from './search'

class InstanceOrphans extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      height: 300,
      selectedRows: [],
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
    const height = document.getElementById('instanceOrphansTable').offsetHeight - C.ContainerMarginHeight
    this.setState({
      height,
    })
  }

  render() {
    const { loading, dispatch, location, orphanedData } = this.props
    const { results, searchBarProps } = searchList(instanceOrphanSearch, orphanedData.data, {
      location,
      dispatch,
      clearSelection: () => this.setState({ selectedRows: [] }),
    })
    const me = this

    const orphanedDataBulkActionsProps = {
      selectedRows: this.state.selectedRows,
      deleteorphanedData(record) {
        if (record?.length > 0) {
          dispatch({
            type: 'orphanedData/bulkDelete',
            payload: { records: record.map(item => { return { name: item.name } }), hash: location?.hash },
            callback: () => {
              me.setState({
                ...me.state,
                selectedRows: [],
              })
            },
          })
        }
      },
    }

    const orphanedDataListProps = {
      dataSource: results,
      rowSelection: {
        selectedRowKeys: this.state.selectedRows.map(item => item.id),
        onChange(_, records) {
          me.setState({
            ...me.state,
            selectedRows: records,
          })
        },
      },
      deleteOrphanedData(record) {
        if (record?.name) {
          dispatch({
            type: 'orphanedData/delete',
            payload: { records: [{ name: record.name }], hash: location?.hash },
          })
        }
      },
      height: this.state.height,
      loading,
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '12px' }}>
        <SearchBar {...searchBarProps}>
          <OrphanedDataBulkActions {...orphanedDataBulkActionsProps} />
        </SearchBar>
        <InstanceOrphansList {...orphanedDataListProps} />
      </div>
    )
  }
}

InstanceOrphans.propTypes = {
  orphanedData: PropTypes.object,
  loading: PropTypes.bool,
  location: PropTypes.object,
  dispatch: PropTypes.func,
}

export default connect(({ orphanedData, loading }) => ({ orphanedData, loading: loading.models.orphanedData }))(InstanceOrphans)
