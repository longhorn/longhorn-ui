import React from 'react'
import PropTypes from 'prop-types'
import { connect } from 'dva'
import { SearchBar } from '../../components/index'
import InstanceManagerList from './InstanceManagerList'
import RefCountVolumeModal from './RefCountVolumeModal'
import C from '../../utils/constants'
import { searchList } from '../../utils/search'
import { instanceManagerSearch } from './search'

class InstanceManager extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      height: 300,
      refCountVolumeModalVisible: false,
      refCountVolumeModalKey: Math.random(),
      refCountVolumeModalDatasource: [],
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
    const height = document.getElementById('instanceManagerTable').offsetHeight - C.ContainerMarginHeight
    this.setState({
      height,
    })
  }

  render() {
    const { loading, location, dispatch, instanceManager, volume } = this.props
    const instanceManagerData = instanceManager.data
    const volumeData = volume.data
    const me = this

    let data = instanceManagerData.map((item) => {
      item.volume = []
      volumeData.forEach(ele => {
        let engineForVolume = ele?.controllers && ele?.controllers[0] && item.name === ele.controllers[0].instanceManagerName
        let replicasForVolume = ele?.replicas?.length > 0 && ele.replicas.some((replica) => replica.instanceManagerName === item.name)
        if (engineForVolume && item.managerType === 'engine') {
          item.volume.push(ele)
        }
        if (replicasForVolume && item.managerType === 'replica') {
          item.volume.push(ele)
        }
        if ((replicasForVolume || engineForVolume) && item.managerType === 'aio') {
          item.volume.push(ele)
        }
      })
      return item
    })

    const { results, searchBarProps } = searchList(instanceManagerSearch, data, { location, dispatch })

    const InstanceManagerListProps = {
      dataSource: results,
      height: this.state.height,
      loading,
      showRefCountVolumeModal: (volumes) => {
        if (volumes) {
          me.setState({
            ...me.state,
            refCountVolumeModalDatasource: volumes,
            refCountVolumeModalVisible: true,
          })
        }
      },
    }

    const RefCountVolumeModalProps = {
      dataSource: this.state.refCountVolumeModalDatasource,
      visible: this.state.refCountVolumeModalVisible,
      onOk: () => {
        me.setState({
          ...me.state,
          refCountVolumeModalDatasource: [],
          refCountVolumeModalVisible: false,
          refCountVolumeModalKey: Math.random(),
        })
      },
    }

    return (
      <div className="content-inner" style={{ display: 'flex', flexDirection: 'column', overflow: 'visible !important' }}>
        <SearchBar {...searchBarProps} />
        <InstanceManagerList {...InstanceManagerListProps} />
        {this.state.refCountVolumeModalVisible && <RefCountVolumeModal key={this.state.refCountVolumeModalKey} {...RefCountVolumeModalProps} />}
      </div>
    )
  }
}

InstanceManager.propTypes = {
  instanceManager: PropTypes.object,
  volume: PropTypes.object,
  loading: PropTypes.bool,
  location: PropTypes.object,
  dispatch: PropTypes.func,
}

export default connect(({ instanceManager, volume, loading }) => ({ instanceManager, volume, loading: loading.models.engineimage }))(InstanceManager)
