import React from 'react'
import PropTypes from 'prop-types'
import { connect } from 'dva'
import { Button } from 'antd'
import { SearchBar } from '../../components/index'
import EngineImageList from './EngineImageList'
import CreateEngineImage from './CreateEngineImage'
import { searchList } from '../../utils/search'
import { engineImageSearch } from './search'

class EngineImage extends React.Component {
  render() {
    const { dispatch, loading, location } = this.props
    const { data, createEngineImageModalVisible, createEngineImageModalKey } = this.props.engineimage
    const { results: engineimages, searchBarProps } = searchList(engineImageSearch, data, { location, dispatch })

    const engineImageListProps = {
      dataSource: engineimages,
      loading,
      deleteEngineImage(record) {
        dispatch({
          type: 'engineimage/delete',
          payload: record,
        })
      },
    }

    const createEngineImageModalProps = {
      item: {
        image: '',
      },
      visible: createEngineImageModalVisible,
      onOk(newEngineImage) {
        dispatch({
          type: 'engineimage/create',
          payload: newEngineImage,
        })
      },
      onCancel() {
        dispatch({
          type: 'engineimage/hideCreateEngineImageModal',
        })
        dispatch({
          type: 'app/changeBlur',
          payload: false,
        })
      },
    }

    const addEngineImage = () => {
      dispatch({
        type: 'engineimage/showCreateEngineImageModal',
      })
      this.setState({
        CreateEngineImageGen() {
          return <CreateEngineImage {...createEngineImageModalProps} />
        },
      })
    }

    return (
      <div className="content-inner">
        <SearchBar {...searchBarProps} />
        <Button className="out-container-button" size="large" type="primary" onClick={addEngineImage}>Deploy Engine Image</Button>
        <EngineImageList {...engineImageListProps} />
        { createEngineImageModalVisible ? <CreateEngineImage key={createEngineImageModalKey} {...createEngineImageModalProps} /> : ''}
      </div>
    )
  }
}

EngineImage.propTypes = {
  engineimage: PropTypes.object,
  loading: PropTypes.bool,
  location: PropTypes.object,
  dispatch: PropTypes.func,
}

export default connect(({ engineimage, loading }) => ({ engineimage, loading: loading.models.engineimage }))(EngineImage)
