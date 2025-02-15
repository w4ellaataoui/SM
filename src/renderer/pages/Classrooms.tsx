import {
  Button,
  Form,
  Input,
  Modal,
  Space,
  Table,
  Typography,
  notification as notifications,
} from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useEffect, useRef, useState } from 'react';
import {
  DeleteOutlined,
  EditOutlined,
  PlusCircleOutlined,
} from '@ant-design/icons';
import { Classroom } from '../utils/types';

export const Classrooms = () => {
  const [notification, contextHolder] = notifications.useNotification({
    maxCount: 1,
    placement: 'topLeft',
  });
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [openAddModal, setOpenAddModal] = useState(false);
  const [idToEdit, setIdToEdit] = useState<number | null>(null);

  const [form] = Form.useForm();
  const containerRef = useRef<HTMLDivElement>(null);

  const columns: ColumnsType<Classroom> = [
    {
      key: 'name',
      title: 'رمز القاعة',
      dataIndex: 'name',
      align: 'right',
    },
    {
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button
            onClick={() => {
              setOpenAddModal(true);
              setIdToEdit(record.id);
              form.setFieldsValue(record);
            }}
            icon={<EditOutlined />}
          />

          <Button
            onClick={() =>
              Modal.confirm({
                title: 'هل أنت متأكد؟',
                icon: <DeleteOutlined style={{ color: 'red' }} />,
                onOk: () => handleDeleteClassroom(record.id),
                okText: 'حذف',
                okButtonProps: {
                  danger: true,
                },
                cancelText: 'رجوع',
              })
            }
            danger
            icon={<DeleteOutlined />}
          />
        </Space>
      ),
      align: 'right',
    },
  ];

  const handleDeleteClassroom = (id: number) => {
    window.electron.ipcRenderer.sendMessage('delete-classroom', id);
  };
  const handleAddClassroom = (data: any) => {
    if (idToEdit) {
      window.electron.ipcRenderer.sendMessage('update-classroom', {
        id: idToEdit,
        classroom: data,
      });
    } else {
      window.electron.ipcRenderer.sendMessage('add-classroom', {
        classroom: data,
      });
    }

    form.resetFields();
    setOpenAddModal(false);
    setIdToEdit(null);
  };
  useEffect(() => {
    window.electron.ipcRenderer.on('fetched-classrooms', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      setClassrooms(res.data);
    });
    window.electron.ipcRenderer.on('added-classroom', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      window.electron.ipcRenderer.sendMessage('fetch-classrooms');
      notification.success({ message: 'تم إضافة القاعة', duration: 1.5 });
    });
    window.electron.ipcRenderer.on('classroom-updated', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      window.electron.ipcRenderer.sendMessage('fetch-classrooms');
      notification.success({ message: 'تم تحديث القاعة', duration: 1.5 });
    });
    window.electron.ipcRenderer.on('classroom-deleted', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      setClassrooms((prev) => prev.filter((classroom) => classroom.id !== res));
      notification.success({ message: 'تم حذف القاعة', duration: 1.5 });
    });
    window.electron.ipcRenderer.sendMessage('fetch-classrooms');
  }, []);

  return (
    <div className={'classroomsWrapper'} ref={containerRef}>
      <h1>القاعات</h1>
      <Button
        onClick={() => setOpenAddModal(true)}
        className="addBtn"
        type="default"
        icon={<PlusCircleOutlined />}
      >
        إضافة
      </Button>
      <Table
        columns={columns}
        dataSource={classrooms}
        // pagination={{
        //   pageSize: 8,
        //   showTotal: (total) => `${total} ${total > 1 ? 'قاعات' : 'قاعة'}`,
        // }}
        pagination={false}
        footer={() => (
          <Typography.Text strong>
            {`${classrooms.length} ${classrooms.length > 1 ? 'قاعات' : 'قاعة'}`}
          </Typography.Text>
        )}
        locale={{ emptyText: 'أضف القاعات' }}
        sticky
      />
      {openAddModal && (
        <Modal
          open={openAddModal}
          title="إضافة قاعة"
          onCancel={() => {
            form.resetFields();
            setOpenAddModal(false);
          }}
          destroyOnClose
          getContainer={() => containerRef.current || document.body}
          footer={
            <Button onClick={() => form.submit()} type="primary">
              إضافة
            </Button>
          }
        >
          <Form
            className="classroom-form"
            form={form}
            onFinish={handleAddClassroom}
          >
            <Form.Item
              label="إسم القاعة"
              name={'name'}
              required
              rules={[
                {
                  required: true,
                  message: 'الرجاء إدخال إسم القاعة',
                },
              ]}
            >
              <Input placeholder="إسم القاعة" autoFocus />
            </Form.Item>
          </Form>
        </Modal>
      )}

      {contextHolder}
    </div>
  );
};

export default Classrooms;
