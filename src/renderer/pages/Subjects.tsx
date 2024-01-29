import { useEffect, useState } from 'react';
import { Level, Subject } from '../utils/types';
import {
  Button,
  Checkbox,
  Col,
  Flex,
  Form,
  Input,
  Modal,
  Row,
  Select,
  notification,
} from 'antd';
import Table, { ColumnsType } from 'antd/es/table';
import { DeleteOutlined, PlusCircleOutlined } from '@ant-design/icons';
import { DefaultOptionType } from 'antd/es/select';
export const Subjects = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [levelsOptions, setLevelsOptions] = useState<DefaultOptionType[]>([]);
  const [updatedSubjects, setUpdatedSubjects] = useState<Subject[]>([]);
  const [openAddModal, setOpenAddModal] = useState(false);
  const [form] = Form.useForm();
  const [notifications, contextHolder] = notification.useNotification({
    maxCount: 1,
    rtl: true,
  });
  const didSubjectsChange = updatedSubjects.some(
    (subject) =>
      subject.passable != subjects.find((sb) => sb.id === subject.id)?.passable,
  );
  const columns: ColumnsType<Subject> = [
    {
      key: 'name',
      title: 'بيان المادة',
      dataIndex: 'name',
      align: 'right',
    },
    {
      key: 'passable',
      title: 'تختبر في الأسبوع المغلق',
      dataIndex: 'passable',
      align: 'right',
      render: (value, record) => (
        <Flex justify="space-between" align="center">
          <Checkbox
            checked={
              updatedSubjects.find((subject) => subject.id === record.id)
                ?.passable
            }
            onChange={(e) => handlePassableChange(record.id, e.target.checked)}
          />
          {!!record.deletable && (
            <Button
              danger
              icon={<DeleteOutlined />}
              onClick={() => handleDeleteSubject(record.id)}
            />
          )}
        </Flex>
      ),
    },
  ];
  const handlePassableChange = (subjectId: number, value: boolean) => {
    setUpdatedSubjects((prev) =>
      prev.map((subject) =>
        subject.id === subjectId
          ? { ...subject, passable: value }
          : { ...subject },
      ),
    );
  };
  const handleUpdateSubjects = () => {
    updatedSubjects.forEach(
      (subject) =>
        subject.passable !==
          subjects.find((sb) => sb.id === subject.id)?.passable &&
        window.electron.ipcRenderer.sendMessage('update-subject', subject),
    );
  };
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
  useEffect(() => {
    window.electron.ipcRenderer.sendMessage('fetch-subjects');
    window.electron.ipcRenderer.sendMessage('fetch-levels');
    window.electron.ipcRenderer.on('fetched-subjects', (arg: any) => {
      setSubjects(arg.data);
      setUpdatedSubjects(arg.data);
    });
    window.electron.ipcRenderer.on('fetched-levels', (data: any) => {
      setLevelsOptions(
        data.map((lvl: Level) => ({
          label: lvl.name,
          value: lvl.id,
        })),
      );
    });
    window.electron.ipcRenderer.on('added-subject', (res: any) => {
      if (res.error) notifications.error({ message: res.error });
      else {
        setSubjects((prev) => [...prev, res.subject]);
        setUpdatedSubjects((prev) => [...prev, res.subject]);

        notifications.success({ message: 'تم إضافة المادة' });
        setOpenAddModal(false);
      }
    });

    window.electron.ipcRenderer.on('deleted-subject', (res: any) => {
      if (res.error) notifications.error({ message: res.error, duration: 10 });
      else {
        setSubjects((prev) => prev.filter((subject) => subject.id !== res.id));
        setUpdatedSubjects((prev) =>
          prev.filter((subject) => subject.id !== res.id),
        );
        notifications.success({ message: 'تم حذف المادة' });
      }
    });
  }, []);
  useEffect(() => {
    window.electron.ipcRenderer.on('updated-subject', (res: any) => {
      if (res.error) notifications.error({ message: res.error });
      else {
        notifications.success({ message: 'تم حفظ المواد' });
        //todo make event return updated id and update only that subject (use .find on updatedSubjects)
        setSubjects([...updatedSubjects]);
      }
    });
  }, [updatedSubjects]);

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
          <Button
            type="primary"
            disabled={!didSubjectsChange}
            onClick={handleUpdateSubjects}
          >
            حفظ
          </Button>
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
          initialValues={{ passable: true }}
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
            name="passable"
            valuePropName="checked"
            label="تختبر في الأسبوع المغلق"
          >
            <Checkbox> </Checkbox>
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
              options={levelsOptions}
              filterOption={(inputValue, option) =>
                option?.name
                  ?.toString()
                  ?.toUpperCase()
                  .indexOf(inputValue.toUpperCase()) !== -1
              }
            />
          </Form.Item>
          <Form.Item name={'deletable'} hidden initialValue={true} />
        </Form>
      </Modal>
      {contextHolder}
    </div>
  );
};

export default Subjects;
