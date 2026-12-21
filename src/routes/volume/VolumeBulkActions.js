import React from 'react'
import PropTypes from 'prop-types'
import { Button, Modal, Icon, Tooltip } from 'antd'
import { detachable, attachable, isRestoring } from './helper'
import { getDisabledReason } from './helper/actionGroups'
import VolumeActionDropdown from './components/VolumeActionDropdown'
import style from './VolumeBulkActions.less'

const confirm = Modal.confirm

function bulkActions({
  selectedRows,
  engineImages,
  bulkDeleteVolume,
  showBulkEngineUpgrade,
  showBulkChangeVolume,
  showBulkAttachHost,
  bulkBackup,
  bulkExpandVolume,
  createPVAndPVC,
  showBulkDetachHost,
  showBulkCloneVolume,
  commandKeyDown,
  showUpdateBulkReplicaCount,
  showUpdateBulkDataLocality,
  showUpdateBulkAccessMode,
  engineUpgradePerNodeLimit,
  showUpdateReplicaAutoBalanceModal,
  backupTargetAvailable,
  backupTargetMessage,
  showBulkUnmapMarkSnapChainRemovedModal,
  trimBulkFilesystem,
  showUpdateBulkBackupTarget,
  showUpdateBulkSnapshotDataIntegrityModal,
  showUpdateReplicaSoftAntiAffinityModal,
  showUpdateReplicaZoneSoftAntiAffinityModal,
  showUpdateReplicaDiskSoftAntiAffinityModal,
  showUpdateBulkFreezeFilesystemForSnapshotModal,
  toggleOfflineRebuildingModal,
  toggleReplicaRebuildingBandwidthLimitModal,
  toggleUblkParamsModal,
  toggleRebuildConcurrentSyncLimitModal,
  createSnapshotGroup
}) {
  const deleteWranElement = (rows) => {
    let workloadResources = []
    let pvResources = []
    let hasPVRows = []
    let hasWorkloadsRows = []
    let hasVolumeAttachedRows = []

    rows.forEach((item) => {
      if (item && item.kubernetesStatus && item.kubernetesStatus.pvStatus && item.kubernetesStatus.pvName) {
        pvResources.push((<div style={{ margin: '10px', color: '#b7b7b7' }}>
          <div style={{ paddingLeft: '10px' }}>PV Name: {item.kubernetesStatus.pvName}</div>
          { !item.kubernetesStatus.lastPVCRefAt && item.kubernetesStatus.pvcName ? <div style={{ paddingLeft: '10px' }}>PVC Name: {item.kubernetesStatus.pvcName}</div> : ''}
        </div>))
        hasPVRows.push(item.name)
      }
      if (item.kubernetesStatus && item.kubernetesStatus.workloadsStatus && !item.kubernetesStatus.lastPodRefAt && item.kubernetesStatus.workloadsStatus.length > 0) {
        workloadResources.push((<div>
          <div style={{ margin: '10px 0px', color: '#b7b7b7' }}>{item.kubernetesStatus.workloadsStatus.map((ele, i) => {
            return (<div key={i} style={{ paddingLeft: '10px' }}>Pod Name: {ele.podName} ({ele.podStatus})</div>)
          })}</div>
        </div>))
        hasWorkloadsRows.push(item.name)
      }
      if (item.state === 'attached') {
        hasVolumeAttachedRows.push(item.name)
      }
    })
    return (<div>
      {hasVolumeAttachedRows.length > 0 ? <div>{`Some of the selected volumes (${hasVolumeAttachedRows.map(item => item).join(', ')}) are attached to a node and may cause errors in any applications using them once they are deleted.`}</div> : ''}
      {workloadResources.length > 0 ? <div>{ `Some of the selected volumes (${hasWorkloadsRows.map(item => item).join(', ')}) have workloads associated with them which may encounter errors once the volume(s) are deleted:` }</div> : '' }
      {workloadResources.map((item, i) => <div key={i}>{item}</div>)}
      {pvResources.length > 0 ? <div>{ `The following resources (PersistentVolumes and PersistentVolumeClaims) associated with these volumes(s) (${hasPVRows.map(item => item).join(', ')}) will be deleted:` }</div> : ''}
      {pvResources.map((item, i) => <div key={i}>{item}</div>)}
      <div style={{ marginTop: 10 }}>{`Are you sure you want to delete volume(s) (${rows.map(item => item.name).join(', ')}) ?`} </div>
    </div>)
  }
  const handleClick = (action) => {
    switch (action) {
      case 'delete':
        if (commandKeyDown) {
          bulkDeleteVolume(selectedRows)
        } else {
          let title = deleteWranElement(selectedRows)
          confirm({
            width: 700,
            title,
            onOk() {
              bulkDeleteVolume(selectedRows)
            },
          })
        }
        break
      case 'upgrade':
        showBulkEngineUpgrade(selectedRows)
        break
      case 'attach':
        showBulkAttachHost(selectedRows)
        break
      case 'bulkChangeVolume':
        showBulkChangeVolume(selectedRows)
        break
      case 'detach':
        showBulkDetachHost(selectedRows)
        break
      case 'bulkCloneVolume':
        showBulkCloneVolume(selectedRows)
        break
      case 'backup':
        bulkBackup(selectedRows)
        break
      case 'updateBulkReplicaCount':
        showUpdateBulkReplicaCount(selectedRows)
        break
      case 'updateBulkDataLocality':
        showUpdateBulkDataLocality(selectedRows)
        break
      case 'updateSnapshotDataIntegrity':
        showUpdateBulkSnapshotDataIntegrityModal(selectedRows)
        break
      case 'updateBulkAccessMode':
        showUpdateBulkAccessMode(selectedRows)
        break
      case 'updateBulkBackupTarget':
        showUpdateBulkBackupTarget(selectedRows)
        break
      case 'createPVAndPVC':
        createPVAndPVC(selectedRows)
        break
      case 'expandVolume':
        bulkExpandVolume(selectedRows)
        break
      case 'updateReplicaAutoBalance':
        showUpdateReplicaAutoBalanceModal(selectedRows)
        break
      case 'updateUnmapMarkSnapChainRemoved':
        showBulkUnmapMarkSnapChainRemovedModal(selectedRows)
        break
      case 'updateReplicaSoftAntiAffinity':
        showUpdateReplicaSoftAntiAffinityModal(selectedRows)
        break
      case 'updateReplicaZoneSoftAntiAffinity':
        showUpdateReplicaZoneSoftAntiAffinityModal(selectedRows)
        break
      case 'updateReplicaDiskSoftAntiAffinity':
        showUpdateReplicaDiskSoftAntiAffinityModal(selectedRows)
        break
      case 'updateFreezeFilesystemForSnapshot':
        showUpdateBulkFreezeFilesystemForSnapshotModal(selectedRows)
        break
      case 'trimFilesystem':
        confirm({
          title: `Are you sure you want to trim (${selectedRows.map(item => item.name).join(', ')}) Filesystem ?`,
          onOk() {
            trimBulkFilesystem(selectedRows)
          },
        })
        break
      case 'offlineReplicaRebuilding':
        toggleOfflineRebuildingModal(selectedRows)
        break
      case 'updateReplicaRebuildingBandwidthLimit':
        toggleReplicaRebuildingBandwidthLimitModal(selectedRows)
        break
      case 'updateUblkNumberOfQueue':
        toggleUblkParamsModal(selectedRows, 'ublkNumberOfQueue')
        break
      case 'updateUblkQueueDepth':
        toggleUblkParamsModal(selectedRows, 'ublkQueueDepth')
        break
      case 'rebuildConcurrentSyncLimit':
        toggleRebuildConcurrentSyncLimitModal(selectedRows)
        break
      case 'createSnapshotGroup':
        createSnapshotGroup(selectedRows)
        break
      default:
    }
  }
  const hasNonAttachedVolume = () => selectedRows.some(item => item.state !== 'attached')
  const hasAction = action => selectedRows.every(item => item.actions && Object.keys(item.actions).includes(action))
  const hasDoingState = (exclusions = []) => selectedRows.some(item => (item.state.endsWith('ing') && !exclusions.includes(item.state)) || item.currentImage !== item.image)
  const isSnapshotDisabled = () => selectedRows.every(item => !item.actions || !item.actions.snapshotCRCreate)
  const disableUpdateBulkReplicaCount = () => selectedRows.some(item => !item.actions || !item.actions.updateReplicaCount)
  const disableUpdateBulkDataLocality = () => selectedRows.some(item => !item.actions || !item.actions.updateDataLocality)
  const disableUpdateReplicaAutoBalance = () => selectedRows.some(item => !item.actions || !item.actions.updateReplicaAutoBalance)
  const disableUpdateAccessMode = () => selectedRows.some(item => (item.kubernetesStatus && item.kubernetesStatus.pvStatus) || !item.actions || !item.actions.updateAccessMode)
  const isHasStandy = () => selectedRows.some(item => item.standby)
  const canUpgradeEngine = () => selectedRows.some(item => (item.state !== 'detached' && item.state !== 'attached'))
  const isFaulted = () => selectedRows.some(item => item.robustness === 'faulted')
  const isHasPVC = () => selectedRows.some(item => item.kubernetesStatus && item.kubernetesStatus.pvStatus && item.kubernetesStatus.pvStatus === 'Bound')
  const hasVolumeRestoring = () => selectedRows.some((selected) => {
    return isRestoring(selected)
  })
  const isAutomaticallyUpgradeEngine = () => {
    return selectedRows.some((item) => {
      if (engineUpgradePerNodeLimit && engineUpgradePerNodeLimit.value !== '0') {
        let defaultEngineImage = engineImages.find(engineImage => engineImage.default)
        if (defaultEngineImage) {
          return item.image === defaultEngineImage.image
        }
        return true
      }
      return false
    })
  }
  const disableExpandVolume = () => selectedRows.some(item => item.conditions?.Scheduled?.status?.toLowerCase() !== 'true')
  const upgradingEngine = () => selectedRows.some((item) => item.currentImage !== item.image)
  /*
  * PV/PVC decides whether to disable it
  */
  const hasMoreOptions = () => engineImages.findIndex(engineImage => selectedRows.findIndex(item => item.image === engineImage.image) === -1) === -1
  const noSelection = selectedRows.length === 0
  const UNSUPPORTED = 'Not supported by the selected volumes in their current state'
  const STANDBY = 'Not available for disaster recovery volumes'
  const RESTORING = 'A selected volume is being restored'
  const UPGRADING = 'A selected volume is upgrading its engine'
  const IN_TRANSITION = 'A selected volume is changing state or upgrading its engine'

  // checks: [blocked, reason] pairs, the action is disabled if any of them is blocked
  const createAction = (key, name, checks = [], tooltip = '') => {
    const reason = getDisabledReason([[noSelection, 'Select at least one volume'], ...checks])
    return { key, name, disabled: reason !== '', tooltip: reason || tooltip }
  }

  const toolbarActions = [
    createAction('attach', 'Attach', [
      [selectedRows.some(item => !attachable(item)), 'All selected volumes must be detached and not restoring'],
    ]),
    createAction('detach', 'Detach', [
      [selectedRows.some(item => !detachable(item)), 'A selected volume is not attached or cannot be detached manually'],
    ]),
    createAction('backup', 'Create Backup', [
      [hasNonAttachedVolume(), 'All selected volumes must be attached'],
      [isSnapshotDisabled(), UNSUPPORTED],
      [hasDoingState(), IN_TRANSITION],
      [isHasStandy(), STANDBY],
      [hasVolumeRestoring(), RESTORING],
      [!backupTargetAvailable, backupTargetMessage || 'No backup target is available'],
    ], backupTargetMessage),
    createAction('createSnapshotGroup', 'Create Snapshot Group', [
      [isHasStandy(), STANDBY],
      [hasVolumeRestoring(), RESTORING],
    ]),
  ]
  const deleteAction = createAction('delete', 'Delete')

  const moreActions = [
    createAction('bulkCloneVolume', 'Clone', [
      [selectedRows.every(item => item.standby || isRestoring(item)), 'Not available for disaster recovery or restoring volumes'],
    ]),
    createAction('expandVolume', 'Expand', [
      [disableExpandVolume(), 'All selected volumes must be scheduled'],
    ]),
    createAction('upgrade', 'Upgrade Engine', [
      [isAutomaticallyUpgradeEngine(), 'The engine is upgraded automatically by Longhorn'],
      [!hasAction('engineUpgrade'), UNSUPPORTED],
      [hasDoingState(), IN_TRANSITION],
      [hasMoreOptions(), 'No other engine image is available'],
      [hasVolumeRestoring(), RESTORING],
      [canUpgradeEngine(), 'All selected volumes must be attached or detached'],
    ]),
    createAction('updateBulkAccessMode', 'Update Access Mode', [
      [isHasStandy(), STANDBY],
      [selectedRows.some(item => item.kubernetesStatus && item.kubernetesStatus.pvStatus), 'A selected volume already has a PV'],
      [disableUpdateAccessMode(), UNSUPPORTED],
    ]),
    createAction('trimFilesystem', 'Trim Filesystem', [
      [hasNonAttachedVolume(), 'All selected volumes must be attached'],
    ]),
    createAction('createPVAndPVC', 'Create PV/PVC', [
      [isHasStandy(), STANDBY],
      [hasVolumeRestoring(), RESTORING],
      [isHasPVC(), 'A selected volume is already bound to a PVC'],
      [isFaulted(), 'A selected volume is faulted'],
      [!hasAction('pvCreate') || !hasAction('pvcCreate'), UNSUPPORTED],
    ]),
    createAction('bulkChangeVolume', 'Activate Disaster Recovery Volume', [
      [selectedRows.some(item => !item.standby), 'Only available for disaster recovery volumes'],
    ]),
    createAction('updateBulkReplicaCount', 'Update Replicas Count', [
      [isHasStandy(), STANDBY],
      [disableUpdateBulkReplicaCount(), UNSUPPORTED],
      [upgradingEngine(), UPGRADING],
    ]),
    createAction('updateBulkDataLocality', 'Update Data Locality', [
      [isHasStandy(), STANDBY],
      [disableUpdateBulkDataLocality(), UNSUPPORTED],
      [upgradingEngine(), UPGRADING],
    ]),
    createAction('updateReplicaAutoBalance', 'Update Replicas Auto Balance', [
      [disableUpdateReplicaAutoBalance(), UNSUPPORTED],
    ]),
    createAction('updateReplicaSoftAntiAffinity', 'Update Replica Soft Anti Affinity'),
    createAction('updateReplicaZoneSoftAntiAffinity', 'Update Replica Zone Soft Anti Affinity'),
    createAction('updateReplicaDiskSoftAntiAffinity', 'Update Replica Disk Soft Anti Affinity'),
    createAction('offlineReplicaRebuilding', 'Update Offline Replica Rebuilding', [
      [selectedRows.every(row => !row.actions?.offlineReplicaRebuilding), UNSUPPORTED],
    ]),
    createAction('updateReplicaRebuildingBandwidthLimit', 'Update Replica Rebuilding Bandwidth Limit', [
      [selectedRows.some(row => row?.dataEngine === 'v1'), 'Only available for v2 data engine volumes'],
    ]),
    createAction('rebuildConcurrentSyncLimit', 'Update Rebuild Concurrent Sync Limit', [
      [selectedRows.some(row => row?.dataEngine === 'v2'), 'Only available for v1 data engine volumes'],
    ]),
    createAction('updateBulkBackupTarget', 'Update Backup Target'),
    createAction('updateSnapshotDataIntegrity', 'Update Snapshot Data Integrity'),
    createAction('updateFreezeFilesystemForSnapshot', 'Update Freeze Filesystem For Snapshot'),
    createAction('updateUnmapMarkSnapChainRemoved', 'Update Snapshots Removal During Trim'),
  ]

  if (selectedRows.some((row) => row?.frontend === 'ublk')) {
    const ublkChecks = [[selectedRows.every((row) => row.state !== 'detached'), 'The volume must be detached']]
    moreActions.push(createAction('updateUblkNumberOfQueue', 'Update UBLK Number of Queue', ublkChecks))
    moreActions.push(createAction('updateUblkQueueDepth', 'Update UBLK Queue Depth', ublkChecks))
  }

  const renderButton = (item, type) => (
    <Tooltip key={item.key} title={item.tooltip}>
      <Button size="large" type={type} disabled={item.disabled} onClick={() => handleClick(item.key)}>{item.name}</Button>
    </Tooltip>
  )

  return (
    <div className={style.bulkActions}>
      {toolbarActions.map(item => renderButton(item, 'primary'))}
      <VolumeActionDropdown actions={moreActions} disabled={noSelection} onMenuClick={({ key }) => handleClick(key)}>
        <Button type="primary" size="large" title="More Actions" aria-label="More Actions"><Icon type="unordered-list" style={{ marginRight: '3px' }} /><Icon type="down" /></Button>
      </VolumeActionDropdown>
      <div className={style.danger}>{renderButton(deleteAction, 'default')}</div>
    </div>
  )
}

bulkActions.propTypes = {
  selectedRows: PropTypes.array,
  engineImages: PropTypes.array,
  bulkDeleteVolume: PropTypes.func,
  showBulkEngineUpgrade: PropTypes.func,
  showBulkChangeVolume: PropTypes.func,
  showBulkAttachHost: PropTypes.func,
  showBulkDetachHost: PropTypes.func,
  showBulkSalvage: PropTypes.func,
  bulkBackup: PropTypes.func,
  createPVAndPVC: PropTypes.func,
  bulkExpandVolume: PropTypes.func,
  showBulkCloneVolume: PropTypes.func,
  showUpdateBulkReplicaCount: PropTypes.func,
  showUpdateBulkDataLocality: PropTypes.func,
  showUpdateBulkBackupTarget: PropTypes.func,
  showUpdateBulkAccessMode: PropTypes.func,
  showUpdateBulkSnapshotDataIntegrityModal: PropTypes.func,
  showUpdateReplicaAutoBalanceModal: PropTypes.func,
  engineUpgradePerNodeLimit: PropTypes.object,
  backupTargetAvailable: PropTypes.bool,
  backupTargetMessage: PropTypes.string,
  commandKeyDown: PropTypes.bool,
  showBulkUnmapMarkSnapChainRemovedModal: PropTypes.func,
  trimBulkFilesystem: PropTypes.func,
  showUpdateBulkFreezeFilesystemForSnapshotModal: PropTypes.func,
  createSnapshotGroup: PropTypes.func,
}

export default bulkActions
