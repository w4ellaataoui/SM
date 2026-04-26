import { useEffect, useState } from 'react';
import { Level, Subject } from '../utils/types';
import {
  Button,
  Checkbox,
  Col,
  Flex,
  Form,
  Input,
  InputNumber,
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
  PlusOutlined,
} from '@ant-design/icons';
import { DefaultOptionType } from 'antd/es/select';
import { AddSubjectToLevel } from '../components/AddSubjectToLevel';
export const Subjects = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [levelsOptions, setLevelsOptions] = useState<DefaultOptionType[]>([]);
  const [openAddModal, setOpenAddModal] = useState(false);
  const [openAddLevelModal, setOpenAddLevelModal] = useState(false);
  const [subjectToUpdate, setSubjectToUpdate] = useState<Subject>();
  const [openEditSubjectModal, setOpenEditSubjectModal] = useState(false);
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();

  const studiedBy = Form.useWatch('studiedBy', form);
  const studiedByEdit = Form.useWatch('studiedBy', editForm);
  const [notifications, contextHolder] = notification.useNotification({
    maxCount: 1,
    rtl: true,
    placement: 'topLeft',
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
              setOpenEditSubjectModal(true);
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
    window.electron.ipcRenderer.sendMessage('add-subject', {
      ...data,
      studiedBy: data.studiedBy.map((levelSubject: any) => ({
        ...levelSubject,
        examDuration1: levelSubject.examDuration1 || 1,
        examDuration2: levelSubject.examDuration2 || 1,
        examDuration3: levelSubject.examDuration3 || 1,
      })),
    });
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
  const handleSubjectChange = (values: any) => {
    window.electron.ipcRenderer.sendMessage('update-subject', {
      studiedBy: values.studiedBy,
    });
  };
  useEffect(() => {
    window.electron.ipcRenderer.sendMessage('fetch-subjects');
    window.electron.ipcRenderer.sendMessage('fetch-levels');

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
        form.resetFields();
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
    window.electron.ipcRenderer.on('updated-subject', (res: any) => {
      if (res.error) notifications.error({ message: res.error });
      else {
        notifications.success({ message: 'تم الحفظ بنجاح' });
        form.resetFields();
        setOpenEditSubjectModal(false);
        window.electron.ipcRenderer.sendMessage('fetch-subjects');
      }
    });
  }, []);
  useEffect(() => {
    window.electron.ipcRenderer.on('fetched-subjects', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      setSubjects(res.data);
      if (subjectToUpdate)
        setSubjectToUpdate(
          res.data.find(
            (subject: Subject) => subject.id === subjectToUpdate.id,
          ),
        );
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('fetched-subjects');
    };
  }, [subjectToUpdate]);
  return (
    <div className={'subjectsWrapper'}>
      <h1>المواد</h1>
      <br />
      <Row gutter={[15, 15]} align={'top'}>
        <Col xs={24} md={16} className="tableWrapper">
          <Table
            size="small"
            rootClassName={'subjectsTable'}
            columns={columns}
            dataSource={subjects}
            pagination={false}
            footer={() => (
              <Typography.Text strong>
                {`${subjects.length} ${subjects.length === 1 || subjects.length > 10 ? 'مادة' : 'مواد'}`}
              </Typography.Text>
            )}
          />
        </Col>
        <Col xs={24} md={8} className="addWrapper">
          <Button
            size="large"
            icon={<PlusCircleOutlined />}
            onClick={() => setOpenAddModal(true)}
          >
            إضافة
          </Button>
        </Col>
      </Row>
      {openAddModal && (
        <Modal
          width={'65%'}
          open={openAddModal}
          title="إضافة مادة"
          onCancel={() => {
            form.resetFields();
            setOpenAddModal(false);
          }}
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
              pagination={false}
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
                {
                  title: 'مدة الاختبار' + ' (الثلاثي الأول)',
                  render: (_, record: any) => (
                    <InputNumber
                      size="small"
                      //@ts-ignore
                      defaultValue={1}
                      step={0.5}
                      //@ts-ignore
                      parser={(value) => {
                        if (!value) return '';
                        if (
                          [
                            0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6,
                          ].includes(parseFloat(value))
                        ) {
                          return value;
                        }
                        return (
                          Math.round(parseFloat(value) * 2) / 2
                        ).toString();
                      }}
                      //@ts-ignore
                      min={0.5}
                      //@ts-ignore
                      max={6}
                      suffix="ساعة"
                      onChange={(value) =>
                        form.setFieldValue(
                          'studiedBy',
                          studiedBy.map((item: any) =>
                            item.id === record.id
                              ? { ...item, examDuration1: value }
                              : item,
                          ),
                        )
                      }
                    />
                  ),
                },
                {
                  title: 'مدة الاختبار' + ' (الثلاثي الثاني)',
                  render: (_, record: any) => (
                    <InputNumber
                      size="small"
                      //@ts-ignore
                      defaultValue={1}
                      step={0.5}
                      //@ts-ignore
                      parser={(value) => {
                        if (!value) return '';
                        if (
                          [
                            0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6,
                          ].includes(parseFloat(value))
                        ) {
                          return value;
                        }
                        return (
                          Math.round(parseFloat(value) * 2) / 2
                        ).toString();
                      }}
                      //@ts-ignore
                      min={0.5}
                      //@ts-ignore
                      max={6}
                      suffix="ساعة"
                      onChange={(value) =>
                        form.setFieldValue(
                          'studiedBy',
                          studiedBy.map((item: any) =>
                            item.id === record.id
                              ? { ...item, examDuration2: value }
                              : item,
                          ),
                        )
                      }
                    />
                  ),
                },
                {
                  title: 'مدة الاختبار' + ' (الثلاثي الثالث)',
                  render: (_, record: any) => (
                    <InputNumber
                      size="small"
                      //@ts-ignore
                      defaultValue={1}
                      step={0.5}
                      //@ts-ignore
                      parser={(value) => {
                        if (!value) return '';
                        if (
                          [
                            0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6,
                          ].includes(parseFloat(value))
                        ) {
                          return value;
                        }
                        return (
                          Math.round(parseFloat(value) * 2) / 2
                        ).toString();
                      }}
                      //@ts-ignore
                      min={0.5}
                      //@ts-ignore
                      max={6}
                      suffix="ساعة"
                      onChange={(value) =>
                        form.setFieldValue(
                          'studiedBy',
                          studiedBy.map((item: any) =>
                            item.id === record.id
                              ? { ...item, examDuration3: value }
                              : item,
                          ),
                        )
                      }
                    />
                  ),
                },
              ]}
              dataSource={studiedBy}
            />
            <Form.Item name={'deletable'} hidden initialValue={true} />
          </Form>
        </Modal>
      )}
      {openEditSubjectModal && (
        <Modal
          width={'65%'}
          className="passable-edit-modal"
          open={openEditSubjectModal}
          title="تحديث المادة"
          onCancel={() => {
            editForm.resetFields();
            setOpenEditSubjectModal(false);
          }}
          destroyOnClose
          footer={<Button onClick={(e) => editForm.submit()}> حفظ</Button>}
        >
          <Typography.Title level={5}>
            اسم المادة:
            <Typography.Text className="subject-name">
              {`  ${subjectToUpdate?.name} `}
            </Typography.Text>
          </Typography.Title>
          <Flex align="center" justify="space-between">
            <Typography.Text>تدرس ل:</Typography.Text>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              iconPosition="end"
              onClick={() => setOpenAddLevelModal(true)}
            >
              إضافة مستوى
            </Button>
          </Flex>
          <Form
            form={editForm}
            onFinish={handleSubjectChange}
            initialValues={{ studiedBy: subjectToUpdate?.studiedBy }}
          >
            <Form.Item name={'studiedBy'}>
              <Table
                pagination={false}
                columns={[
                  {
                    title: 'المستوى',
                    render: (_, record) => record.name,
                  },
                  {
                    title: 'تختبر في الأسبوع المغلق',
                    render: (_, record: any) => (
                      <Checkbox
                        defaultChecked={record.LevelSubject.passable}
                        onChange={(e) =>
                          editForm.setFieldValue(
                            'studiedBy',
                            studiedByEdit.map((item: any) =>
                              item.id === record.id
                                ? { ...item, passable: e.target.checked }
                                : item,
                            ),
                          )
                        }
                      ></Checkbox>
                    ),
                  },
                  {
                    title: 'مدة الاختبار' + ' (الثلاثي الأول)',
                    render: (_, record: any) => (
                      <InputNumber
                        size="small"
                        //@ts-ignore
                        defaultValue={record.LevelSubject.examDuration1}
                        step={0.5}
                        //@ts-ignore
                        parser={(value) => {
                          if (!value) return '';
                          if (
                            [
                              0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6,
                            ].includes(parseFloat(value))
                          ) {
                            return value;
                          }
                          return (
                            Math.round(parseFloat(value) * 2) / 2
                          ).toString();
                        }}
                        //@ts-ignore
                        min={0.5}
                        //@ts-ignore
                        max={6}
                        suffix="ساعة"
                        onChange={(value) =>
                          editForm.setFieldValue(
                            'studiedBy',
                            studiedByEdit.map((item: any) =>
                              item.id === record.id
                                ? { ...item, examDuration1: value }
                                : item,
                            ),
                          )
                        }
                      />
                    ),
                  },
                  {
                    title: 'مدة الاختبار' + ' (الثلاثي الثاني)',
                    render: (_, record: any) => (
                      <InputNumber
                        size="small"
                        //@ts-ignore
                        defaultValue={record.LevelSubject.examDuration2}
                        step={0.5}
                        //@ts-ignore
                        parser={(value) => {
                          if (!value) return '';
                          if (
                            [
                              0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6,
                            ].includes(parseFloat(value))
                          ) {
                            return value;
                          }
                          return (
                            Math.round(parseFloat(value) * 2) / 2
                          ).toString();
                        }}
                        //@ts-ignore
                        min={0.5}
                        //@ts-ignore
                        max={6}
                        suffix="ساعة"
                        onChange={(value) =>
                          editForm.setFieldValue(
                            'studiedBy',
                            studiedByEdit.map((item: any) =>
                              item.id === record.id
                                ? { ...item, examDuration2: value }
                                : item,
                            ),
                          )
                        }
                      />
                    ),
                  },
                  {
                    title: 'مدة الاختبار' + ' (الثلاثي الثالث)',
                    render: (_, record: any) => (
                      <InputNumber
                        size="small"
                        //@ts-ignore
                        defaultValue={record.LevelSubject.examDuration3}
                        step={0.5}
                        //@ts-ignore
                        parser={(value) => {
                          if (!value) return '';
                          if (
                            [
                              0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6,
                            ].includes(parseFloat(value))
                          ) {
                            return value;
                          }
                          return (
                            Math.round(parseFloat(value) * 2) / 2
                          ).toString();
                        }}
                        //@ts-ignore
                        min={0.5}
                        //@ts-ignore
                        max={6}
                        suffix="ساعة"
                        onChange={(value) =>
                          editForm.setFieldValue(
                            'studiedBy',
                            studiedByEdit.map((item: any) =>
                              item.id === record.id
                                ? { ...item, examDuration3: value }
                                : item,
                            ),
                          )
                        }
                      />
                    ),
                  },
                ]}
                dataSource={subjectToUpdate?.studiedBy}
              />
            </Form.Item>
          </Form>
        </Modal>
      )}
      {openAddLevelModal && (
        <AddSubjectToLevel
          open={openAddLevelModal}
          onClose={() => setOpenAddLevelModal(false)}
          subject={subjectToUpdate!}
        />
      )}
      {contextHolder}
    </div>
  );
};

export default Subjects;
