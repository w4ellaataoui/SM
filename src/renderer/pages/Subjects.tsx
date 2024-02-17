import { useEffect, useState } from 'react';
import { Level, Subject } from '../utils/types';
import {
  Button,
  Checkbox,
  Col,
  Form,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Typography,
  notification,
} from 'antd';
import Table, { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  PlusCircleOutlined,
} from '@ant-design/icons';
import { DefaultOptionType } from 'antd/es/select';
export const Subjects = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [levelsOptions, setLevelsOptions] = useState<DefaultOptionType[]>([]);
  const [openAddModal, setOpenAddModal] = useState(false);
  const [subjectToUpdate, setSubjectToUpdate] = useState<Subject>();
  const [openEditPassableModal, setOpenEditPassableModal] = useState(false);
  const [form] = Form.useForm();
  const studiedBy = Form.useWatch('studiedBy', form);
  const [notifications, contextHolder] = notification.useNotification({
    maxCount: 1,
    rtl: true,
  });

  const columns: ColumnsType<Subject> = [
    {
      key: 'name',
      title: 'بيان المادة',
      dataIndex: 'name',
      align: 'right',
    },
    {
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button
            onClick={() => {
              setSubjectToUpdate(record);
              setOpenEditPassableModal(true);
            }}
            icon={<EditOutlined />}
          />
          {!!record.deletable && (
            <Button
              danger
              icon={<DeleteOutlined />}
              onClick={() => handleDeleteSubject(record.id)}
            />
          )}
        </Space>
      ),
    },
  ];
  const handleAddSubject = (data: any) => {
    window.electron.ipcRenderer.sendMessage('add-subject', data);
  };
  const handleDeleteSubject = (id: number) => {
    Modal.confirm({
      title: 'هل أنت متأكد؟',
      icon: <DeleteOutlined style={{ color: 'red' }} />,
      onOk: () => window.electron.ipcRenderer.sendMessage('delete-subject', id),
      okText: 'حذف',
      okButtonProps: {
        danger: true,
      },
      cancelText: 'رجوع',
    });
  };
  const handlePassableChange = (checked: boolean, id: number) => {
    window.electron.ipcRenderer.sendMessage('change-subject-passable', {
      LevelSubjectId: id,
      passable: checked,
    });
  };
  useEffect(() => {
    window.electron.ipcRenderer.sendMessage('fetch-subjects');
    window.electron.ipcRenderer.sendMessage('fetch-levels');
    window.electron.ipcRenderer.on('fetched-subjects', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      setSubjects(res.data);
    });
    window.electron.ipcRenderer.on('fetched-levels', (data: any) => {
      setLevelsOptions(
        data.levels.map((lvl: Level) => ({
          label: lvl.name,
          value: lvl.id,
        })),
      );
    });
    window.electron.ipcRenderer.on('added-subject', (res: any) => {
      if (res.error) notifications.error({ message: res.error });
      else {
        window.electron.ipcRenderer.sendMessage('fetch-subjects');
        notifications.success({ message: 'تم إضافة المادة' });
        setOpenAddModal(false);
      }
    });

    window.electron.ipcRenderer.on('deleted-subject', (res: any) => {
      if (res.error) notifications.error({ message: res.error, duration: 10 });
      else {
        setSubjects((prev) => prev.filter((subject) => subject.id !== res.id));
        notifications.success({ message: 'تم حذف المادة' });
      }
    });
    window.electron.ipcRenderer.on('changed-subject-passable', (res: any) => {
      if (res.error) notifications.error({ message: res.error });
      else {
        notifications.success({ message: 'تم الحفظ بنجاح' });
        window.electron.ipcRenderer.sendMessage('fetch-subjects');
      }
    });
  }, []);

  return (
    <div className={'subjectsWrapper'}>
      <h1>المواد</h1>
      <br />
      <Row gutter={[15, 15]}>
        <Col xs={24} md={16} className="tableWrapper">
          <Table
            rootClassName={'subjectsTable'}
            columns={columns}
            dataSource={subjects}
            pagination={{
              pageSize: 8,
              showTotal: (total) =>
                `${total} ${total === 1 || total > 10 ? 'مادة' : 'مواد'}`,
            }}
          />
        </Col>
        <Col xs={24} md={8} className="addWrapper">
          <Button
            icon={<PlusCircleOutlined />}
            onClick={() => setOpenAddModal(true)}
          >
            إضافة
          </Button>
        </Col>
      </Row>
      <Modal
        open={openAddModal}
        title="إضافة مادة"
        onCancel={() => setOpenAddModal(false)}
        destroyOnClose
        footer={
          <Button onClick={() => form.submit()} type="primary">
            إضافة
          </Button>
        }
      >
        <Form
          form={form}
          onFinish={handleAddSubject}
          initialValues={{ studiedBy: [] }}
        >
          <Form.Item
            name={'name'}
            required
            rules={[
              {
                required: true,
                message: 'الرجاء إدخال إسم المادة',
              },
            ]}
          >
            <Input placeholder="إسم المادة" />
          </Form.Item>

          <Form.Item
            name="studiedBy"
            required
            rules={[
              {
                required: true,
                message: 'الرجاء إدخال المستويات',
              },
            ]}
          >
            <Select
              placeholder="تدرس للمستويات"
              allowClear
              mode="multiple"
              showSearch
              value={studiedBy}
              options={levelsOptions}
              onDeselect={(_, option) =>
                form.setFieldValue(
                  'studiedBy',
                  studiedBy.filter((item: any) => item.id !== option.value),
                )
              }
              onSelect={(value) =>
                form.setFieldValue('studiedBy', [
                  ...studiedBy,
                  { id: value, value, passable: false },
                ])
              }
              filterOption={(inputValue, option) =>
                option?.name
                  ?.toString()
                  ?.toUpperCase()
                  .indexOf(inputValue.toUpperCase()) !== -1
              }
            />
          </Form.Item>
          <Table
            columns={[
              {
                title: 'المستوى',
                render: (_, record) =>
                  levelsOptions.find((lvl) => lvl.value === record.id)?.label,
              },
              {
                title: 'تختبر في الأسبوع المغلق',
                render: (_, record: any) => (
                  <Checkbox
                    defaultChecked={record.passable}
                    onChange={(e) =>
                      form.setFieldValue(
                        'studiedBy',
                        studiedBy.map((item: any) =>
                          item.id === record.id
                            ? { ...item, passable: e.target.checked }
                            : item,
                        ),
                      )
                    }
                  ></Checkbox>
                ),
              },
            ]}
            dataSource={studiedBy}
          />
          <Form.Item name={'deletable'} hidden initialValue={true} />
        </Form>
      </Modal>
      {openEditPassableModal && (
        <Modal
          className="passable-edit-modal"
          open={openEditPassableModal}
          title="تحديث المادة"
          onCancel={() => setOpenEditPassableModal(false)}
          destroyOnClose
          footer={false}
        >
          <Typography.Title level={5}>
            اسم المادة:
            <Typography.Text className="subject-name">
              {`  ${subjectToUpdate?.name} `}
            </Typography.Text>
          </Typography.Title>
          <Typography.Text>تدرس ل:</Typography.Text>
          <Table
            columns={[
              { title: 'المستوى', render: (_, record) => record.name },
              {
                title: 'تختبر في الأسبوع المغلق',
                render: (_, record: any) => (
                  <Checkbox
                    defaultChecked={record.LevelSubject?.passable}
                    onChange={(e) =>
                      handlePassableChange(
                        e.target.checked,
                        record.LevelSubject.id,
                      )
                    }
                  ></Checkbox>
                ),
              },
            ]}
            dataSource={subjectToUpdate?.studiedBy}
          />
        </Modal>
      )}
      {contextHolder}
    </div>
  );
};

export default Subjects;
