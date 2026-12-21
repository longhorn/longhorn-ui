import React, { useEffect, useState, useRef } from 'react'
import PropTypes from 'prop-types'
import { connect } from 'dva'
import cx from 'classnames'
import { SearchBar } from '../../components/index'
import BackupBackingImageList from './BackupBackingImageList'
import BackupBackingImageBulkActions from './BackupBackingImageBulkActions'
import RestoreBackupBackingImageModal from './RestoreBackupBackingImageModal'
import { searchList } from '../../utils/search'
import { backupBackingImageSearch } from './search'
import styles from './BackupBackingImage.less'

function BackupBackingImage({
  backingImage,
  loading,
  dispatch,
  location = {},
  className,
  searchParam = 'q',
  v1DataEngineEnabled = true,
  v2DataEngineEnabled = false
}) {
  const containerRef = useRef(null)
  const actionBarRef = useRef(null)
  const [tableBodyHeight, setTableBodyHeight] = useState(0)

  // calculate table body height
  useEffect(() => {
    const calculateTableBodyHeight = () => {
      if (containerRef.current) {
        const containerHeight = containerRef.current.getBoundingClientRect().height || 0
        const actionBarHeight = actionBarRef.current.getBoundingClientRect().height || 0
        const tableHeaderHeight = document.querySelector('.ant-table-thead')?.getBoundingClientRect().height || 0
        const paginationHeight = 48
        const containerPadding = 24

        const tableBodyHeightValue = containerHeight - actionBarHeight - tableHeaderHeight - paginationHeight - containerPadding
        setTableBodyHeight(tableBodyHeightValue)
      }
    }

    calculateTableBodyHeight()
    window.addEventListener('resize', calculateTableBodyHeight)

    return () => {
      window.removeEventListener('resize', calculateTableBodyHeight)
    }
  }, [])

  const {
    bbiSelectedRows,
    bbiData = [],
    bbiSelected,
    restoreBackupBackingImageModalVisible,
  } = backingImage

  const { results: backupBackingImage, searchBarProps } = searchList(backupBackingImageSearch, bbiData, {
    location,
    dispatch,
    param: searchParam,
    clearSelection: () => dispatch({ type: 'backingImage/changeSelection', payload: { bbiSelectedRows: [] } }),
  })

  const backupBackingImageBulkActionsProps = {
    bbiSelectedRows,
    deleteBackupBackingImages(records) {
      dispatch({
        type: 'backingImage/bulkDeleteBackupBackingImage',
        payload: records,
      })
    },
  }

  const backupBackingImageListProps = {
    dataSource: backupBackingImage,
    height: tableBodyHeight,
    loading,
    deleteBackupBackingImage(record) {
      dispatch({
        type: 'backingImage/deleteBackupBackingImage',
        payload: record,
      })
    },
    restoreBackingImage(record) {
      dispatch({
        type: 'backingImage/showRestoreBackingImage',
        payload: {
          bbiSelected: record,
        },
      })
    },
    rowSelection: {
      selectedRowKeys: bbiSelectedRows.map(item => item.id),
      onChange(_, records) {
        dispatch({
          type: 'backingImage/changeSelection',
          payload: {
            bbiSelectedRows: records,
          },
        })
      },
    },
  }

  const restoreBBiModalProps = {
    item: bbiSelected,
    visible: restoreBackupBackingImageModalVisible,
    v1DataEngineEnabled,
    v2DataEngineEnabled,
    onOk(item, params) {
      dispatch({
        type: 'backingImage/restoreBackingImage',
        payload: {
          item,
          params,
        },
      })
    },
    onCancel() {
      dispatch({
        type: 'backingImage/hideRestoreBackingImageModal',
      })
    },
  }

  return (
    <>
      <div id="backupBackingImageTable" ref={containerRef} className={cx(styles.container, className)}>
        <div ref={actionBarRef} className={styles.row}>
          <SearchBar {...searchBarProps}>
            <BackupBackingImageBulkActions {...backupBackingImageBulkActionsProps} />
          </SearchBar>
        </div>
        <BackupBackingImageList {...backupBackingImageListProps} />
      </div>
      {<RestoreBackupBackingImageModal {...restoreBBiModalProps} />}
    </>
  )
}

BackupBackingImage.propTypes = {
  backingImage: PropTypes.object,
  loading: PropTypes.bool,
  location: PropTypes.object,
  dispatch: PropTypes.func,
  className: PropTypes.string,
  searchParam: PropTypes.string,
  v1DataEngineEnabled: PropTypes.bool,
  v2DataEngineEnabled: PropTypes.bool,
}

export default connect(({
  backingImage,
  loading,
  dispatch
}) => ({
  backingImage,
  loading: loading.models.backingImage,
  dispatch
}))(BackupBackingImage)
