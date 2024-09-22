import { InboxOutlined } from '@ant-design/icons';

import { Modal, notification, Typography, Upload } from 'antd';
import { FC, useEffect, useState } from 'react';
type RestoreDataModalProps = {
  open: boolean;
  setOpen: Function;
};
export const RestoreDataModal: FC<RestoreDataModalProps> = ({
  open,
  setOpen,
}) => {
  const [file, setFile] = useState<any>();
  const handleRestore = () => {
    window.electron.ipcRenderer.sendMessage('restore-data', file.path);
  };
  useEffect(() => {
    window.electron.ipcRenderer.on('restored-data', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      else {
        notification.success({
          duration: 2,
          showProgress: true,
          message: res.message,
          description: 'سيتم تحديث التطبيق الآن',
        });
        setTimeout(() => {
          window.electron.ipcRenderer.sendMessage('reload-app');
        }, 2000);
      }
      setOpen(false);
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('restored-data');
    };
  }, []);
  return (
    <Modal
      className="restore-modal"
      open={open}
      onCancel={() => setOpen(false)}
      onOk={() =>
        Modal.confirm({
          title: 'هل أنت متأكد؟',
          content: (
            <p style={{ direction: 'rtl' }}>
              سيتم استبدال جميع البيانات الحالية!
            </p>
          ),
          onOk: () => handleRestore(),
          okText: 'نعم',
          cancelText: 'لا',
        })
      }
      destroyOnClose
      okText="إسترجاع البيانات"
      okButtonProps={{ disabled: !file }}
      cancelText="الرجوع"
    >
      <Typography.Title level={4}>
        الرجاء تحميل ملف البيانات المحفوظ
      </Typography.Title>
      <Upload.Dragger
        className="uploader"
        accept=".sqlite"
        showUploadList
        beforeUpload={(file) => {
          setFile(file);
          return false;
        }}
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">
          انقر أو اسحب الملف إلى هذه المنطقة للتحميل
        </p>
        <p className="ant-upload-hint">
          يرجى اختيار الملف الذي قمت بحفظه باستخدام البرنامج
        </p>
      </Upload.Dragger>
    </Modal>
  );
};
