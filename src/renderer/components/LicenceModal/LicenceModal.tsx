import './LicenceModal.scss';

import { Form, Input, Modal, Typography, notification } from 'antd';
import { FC, useEffect } from 'react';

interface LicenceModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
}

export const LicenceModal: FC<LicenceModalProps> = ({ open, setOpen }) => {
  const [form] = Form.useForm();

  const handleSubmit = (values: { licence: string }) => {
    window.electron.ipcRenderer.sendMessage('enter-licence-key', {
      licence: values.licence,
    });
  };
  useEffect(() => {
    window.electron.ipcRenderer.on('entered-licence-key', (res: any) => {
      console.log(res);

      if (res.error) {
        return notification.error({ message: res.error });
      } else {
        notification.success({
          message: res.message,
        });
        setOpen(false);
      }
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('entered-licence-key');
    };
  }, []);
  return (
    <Modal
      className="licence-modal"
      open={open}
      onCancel={() => setOpen(false)}
      okText="تأكيد"
      cancelText="إلغاء"
      onOk={() => form.submit()}
      getContainer={() => document.querySelector('.ant-layout-content')!}
    >
      <Typography.Title level={4} dir="rtl" className="modal-title">
        إدخال مفتاح الاشتراك
      </Typography.Title>
      <Form form={form} onFinish={handleSubmit} dir="rtl">
        <Form.Item
          label="مفتاح الاشتراك"
          name="licence"
          rules={[{ required: true, message: 'الرجاء إدخال مفتاح الاشتراك' }]}
        >
          <Input placeholder="مفتاح الاشتراك" />
        </Form.Item>
      </Form>
    </Modal>
  );
};
