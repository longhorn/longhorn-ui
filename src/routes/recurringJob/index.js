import React from 'react'
import PropTypes from 'prop-types'
import { connect } from 'dva'
import CreateRecurringJob from './CreateRecurringJob'
import RecurringJobList from './RecurringJobList'
import { SearchBar } from '../../components/index'
import RecurringJobBulkActions from './RecurringJobBulkActions'
import { Button } from 'antd'
import C from '../../utils/constants'
import { searchList } from '../../utils/search'
import { recurringJobSearch } from './search'

class RecurringJob extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      height: 300,
      isEdit: false,
      selected: {},
      createRecurringJobModalVisible: false,
      createRecurringJobModalKey: Math.random(),
      currentCron: '0 0 * * *',
      modalCronOpts: {
        visible: false,
      },
      ReactCronKey: Math.random(),
      modulerCronDisabled: false,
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
    const height = document.getElementById('recurringJobTable').offsetHeight - C.ContainerMarginHeight
    this.setState({
      height,
    })
  }

  showCreateRecurringJobModal =() => {
    this.setState({
      ...this.state,
      isEdit: false,
      selected: {},
      createRecurringJobModalVisible: true,
      createRecurringJobModalKey: Math.random(),
    })
  }

  onCronCancel = () => {
    this.setState({
      ...this.state,
      modalCronOpts: {
        visible: false,
      },
    })
  }

  saveDisabled = () => {
    this.setState({
      ...this.state,
      modulerCronDisabled: true,
    })
  }

  changeCron = (cron) => {
    this.setState({
      ...this.state,
      currentCron: cron,
      modulerCronDisabled: false,
    })
  }

  openCronModal = () => {
    this.setState({
      ...this.state,
      modalCronOpts: {
        visible: true,
      },
      ReactCronKey: Math.random(),
    })
  }

  render() {
    const me = this
    const { dispatch, loading, location } = this.props
    const { data } = this.props.recurringJob
    const { results: recurringJobs, searchBarProps } = searchList(recurringJobSearch, data, {
      location,
      dispatch,
      clearSelection: () => this.setState({ selectedRows: [] }),
    })
    recurringJobs.sort((a, b) => a.name.localeCompare(b.name))
    const createRecurringJobModalProps = {
      item: this.state.selected,
      visible: this.state.createRecurringJobModalVisible,
      isEdit: this.state.isEdit,
      onOk(newRecurringJob) {
        me.setState({
          ...me.state,
          createRecurringJobModalVisible: false,
        })
        if (me.state.isEdit) {
          dispatch({
            type: 'recurringJob/edit',
            payload: newRecurringJob,
            callback: () => {
              me.setState({
                ...me.state,
                currentCron: '0 0 * * *',
              })
            },
          })
        } else {
          dispatch({
            type: 'recurringJob/create',
            payload: newRecurringJob,
            callback: () => {
              me.setState({
                ...me.state,
                currentCron: '0 0 * * *',
              })
            },
          })
        }
      },
      onCancel() {
        me.setState({
          ...me.state,
          createRecurringJobModalVisible: false,
          currentCron: '0 0 * * *',
        })
      },
      cronProps: {
        modulerCronDisabled: this.state.modulerCronDisabled,
        modalCronOpts: this.state.modalCronOpts,
        onCronCancel: this.onCronCancel,
        cron: this.state.currentCron,
        ReactCronKey: this.state.ReactCronKey,
        saveDisabled: this.saveDisabled,
        changeCron: this.changeCron,
        openCronModal: this.openCronModal,
      },
    }

    const recurringJobListProps = {
      dataSource: recurringJobs,
      height: this.state.height,
      loading,
      rowSelection: {
        selectedRowKeys: this.state.selectedRows.map(item => item.id),
        onChange(_, records) {
          me.setState({
            ...me.state,
            selectedRows: records,
          })
        },
      },
      deleteRecurringJob(record) {
        dispatch({
          type: 'recurringJob/delete',
          payload: record,
        })
      },
      editRecurringJob(record) {
        me.setState({
          ...me.state,
          isEdit: true,
          selected: record,
          currentCron: record.cron,
          createRecurringJobModalVisible: true,
          createRecurringJobModalKey: Math.random(),
        })
      },
    }

    const recurringJobBulkActionsProps = {
      selectedRows: this.state.selectedRows,
      deleteRecurringJob(record) {
        dispatch({
          type: 'recurringJob/bulkDelete',
          payload: record,
          callback: () => {
            me.setState({
              ...me.state,
              selectedRows: [],
            })
          },
        })
      },
    }

    return (
      <div className="content-inner" style={{ display: 'flex', flexDirection: 'column', overflow: 'visible !important' }}>
        <SearchBar {...searchBarProps}>
          <RecurringJobBulkActions {...recurringJobBulkActionsProps} />
        </SearchBar>
        <Button className="out-container-button" size="large" type="primary" onClick={this.showCreateRecurringJobModal}>Create Recurring Job</Button>
        {this.state.createRecurringJobModalVisible && <CreateRecurringJob key={this.createRecurringJobModalKey} {...createRecurringJobModalProps} />}
        <RecurringJobList {...recurringJobListProps} />
      </div>
    )
  }
}

RecurringJob.propTypes = {
  recurringJob: PropTypes.object,
  loading: PropTypes.bool,
  location: PropTypes.object,
  dispatch: PropTypes.func,
}

export default connect(({ recurringJob, loading }) => ({ recurringJob, loading: loading.models.recurringJob }))(RecurringJob)
