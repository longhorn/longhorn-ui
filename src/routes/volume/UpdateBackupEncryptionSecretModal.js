import React from 'react'
import PropTypes from 'prop-types'
import { Form, Input } from 'antd'
import { ModalBlur } from '../../components'
const FormItem = Form.Item

const formItemLayout = {
  labelCol: {
    span: 6,
  },
  wrapperCol: {
    span: 16,
  },
}

const modal = ({
  item,
  visible,
  onCancel,
  onOk,
  form: {
    getFieldDecorator,
    getFieldValue,
  },
}) => {
  function handleOk() {
    const data = { backupEncryptionSecret: getFieldValue('backupEncryptionSecret').trim() }
    const url = item?.actions?.updateBackupEncryptionSecret
    onOk(data, url)
  }

  const modalOpts = {
    title: 'Update Backup Encryption Secret',
    visible,
    onCancel,
    onOk: handleOk,
  }
  if (!item) {
    return null
  }
  return (
    <ModalBlur {...modalOpts}>
      <Form layout="horizontal">
        <FormItem
          label="Secret Name"
          extra="Leave empty to follow the global setting. The encryption of a volume's backups is fixed by its first backup and cannot be changed afterwards."
          {...formItemLayout}
        >
          {getFieldDecorator('backupEncryptionSecret', {
            initialValue: item.backupEncryptionSecret || '',
          })(<Input />)}
        </FormItem>
      </Form>
    </ModalBlur>
  )
}

modal.propTypes = {
  form: PropTypes.object.isRequired,
  visible: PropTypes.bool,
  onCancel: PropTypes.func,
  item: PropTypes.object,
  onOk: PropTypes.func,
}

export default Form.create()(modal)
