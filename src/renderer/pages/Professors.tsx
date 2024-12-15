import {
  Button,
  DatePicker,
  Flex,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Tooltip,
  Typography,
  notification as notifications,
} from 'antd';
import { DefaultOptionType } from 'antd/es/select';
import { ColumnsType } from 'antd/es/table';
import Title from 'antd/es/typography/Title';
import dayjs from 'dayjs';
import { useEffect, useRef, useState } from 'react';
import {
  DeleteOutlined,
  EditOutlined,
  PlusCircleOutlined,
} from '@ant-design/icons';
import Icon from '@ant-design/icons/lib/components/Icon';
import { Classroom } from '../public/img';
import { rtl } from '../utils/helpers';
import { Professor, Subject } from '../utils/types';

export const Professors = () => {
  const [notification, contextHolder] = notifications.useNotification({
    maxCount: 1,
    placement: 'topLeft',
  });
  const [profs, setProfs] = useState<Professor[]>([]);
  const [profClasses, setProfClasses] = useState<any>([]);
  const [openProfClassesModal, setOpenProfClassesModal] = useState(false);
  const [specialityFilter, setSpecialityFilter] = useState(undefined);
  const [openAddModal, setOpenAddModal] = useState(false);
  const [idToEdit, setIdToEdit] = useState<number | null>(null);
  const [subjectsOptions, setSubjectsOptions] = useState<DefaultOptionType[]>(
    [],
  );
  const [teachedSubjects, setTeachedSubjects] = useState<number[]>([]);
  const [speciality, setSpeciality] = useState();
  const [form] = Form.useForm();
  const observation = Form.useWatch('observation', form);
  const containerRef = useRef<HTMLDivElement>(null);
  const handleViewClasses = (profId: number) => {
    window.electron.ipcRenderer.sendMessage('fetch-prof-classes', { profId });
  };
  const handleRemoveAssignment = (id: number) => {
    window.electron.ipcRenderer.sendMessage('remove-prof-from-class', id);
  };
  const columns: ColumnsType<Professor> = [
    {
      key: 'name',
      title: 'الإسم و الّقب',
      dataIndex: 'name',
      align: 'right',
      sorter: (a, b) => a.name.localeCompare(b.name, 'ar'),
      defaultSortOrder: 'ascend',
    },
    {
      key: 'specialty',
      title: 'الإختصاص',
      align: 'right',
      render: (_, record) => record.speciality?.name,
    },
    {
      key: 'recruitmentDate',
      title: 'تاريخ الإنتداب',
      dataIndex: 'recruitmentDate',
      align: 'right',
      render: (recruitmentDate) => dayjs(recruitmentDate).format('YYYY/MM/DD'),
      sorter: (a, b) =>
        dayjs(a.recruitmentDate).isBefore(dayjs(b.recruitmentDate)) ? -1 : 1,
    },
    {
      key: 'observation',
      title: 'الملاحظة',
      dataIndex: 'observation',
      align: 'right',
    },
    {
      key: 'subjects',
      title: 'المواد التي يدرسها',
      render: (_, record) =>
        record.subjects?.map((subject) => subject.name)?.join('،'),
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

              form.setFieldValue(
                'recruitmentDate',
                dayjs(record.recruitmentDate),
              );
              form.setFieldValue(
                'subjectIds',
                record.subjects?.map((sub) => sub.id),
              );
            }}
            icon={<EditOutlined />}
          />

          <Button
            onClick={() =>
              Modal.confirm({
                title: 'هل أنت متأكد؟',
                icon: <DeleteOutlined style={{ color: 'red' }} />,
                onOk: () => handleDeleteProf(record.id),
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
          <Button
            type="text"
            icon={
              <Tooltip title="لائحة الأقسام">
                <Icon component={() => <Classroom />}></Icon>
              </Tooltip>
            }
            onClick={() => handleViewClasses(record.id)}
          />
        </Space>
      ),
      align: 'right',
    },
  ];
  const classesColumns: ColumnsType<any> = [
    {
      key: 'name',
      title: 'الإسم',
      align: 'right',
      render: (_, record) => rtl(record.Class.name),
    },
    {
      key: 'subjet',
      title: 'المادة',
      align: 'right',
      render: (_, record) => record.SubjectProf?.Subject?.name,
    },
    {
      key: 'actions',
      align: 'left',
      render: (_, record) => (
        <Tooltip title="حذف من اللائحة">
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={() =>
              Modal.confirm({
                title: ' هل أنت متأكد؟ ',
                type: 'warn',
                onOk: () => handleRemoveAssignment(record.id),
                okButtonProps: { danger: true, icon: <DeleteOutlined /> },
                okText: 'حذف',
                cancelText: 'رجوع',
                maskClosable: true,
              })
            }
          />
        </Tooltip>
      ),
    },
  ];
  const handleDeleteProf = (id: number) => {
    window.electron.ipcRenderer.sendMessage('delete-prof', id);
  };
  const handleAddProf = (data: any) => {
    let profPayload = {
      ...data,
      recruitmentDate: data.recruitmentDate.toISOString(),
      observation: observation
        ? `${observation || ''} ${observation === 'تكملة' ? data.institution : ''}`
        : undefined,
    };
    delete profPayload.subjectIds;
    delete profPayload.institution;
    if (idToEdit) {
      window.electron.ipcRenderer.sendMessage('update-prof', {
        id: idToEdit,
        prof: profPayload,
        subjectIds: data.subjectIds,
      });
    } else {
      window.electron.ipcRenderer.sendMessage('add-prof', {
        prof: profPayload,
        subjectIds: data.subjectIds,
      });
    }

    form.resetFields();
    setTeachedSubjects([]);
    setOpenAddModal(false);
    setIdToEdit(null);
  };
  useEffect(() => {
    window.electron.ipcRenderer.on('fetched-profs', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      setProfs(JSON.parse(res));
    });
    window.electron.ipcRenderer.on('prof-added', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      window.electron.ipcRenderer.sendMessage('fetch-profs');
      notification.success({ message: 'تم إضافة الأستاذ ' });
    });
    window.electron.ipcRenderer.on('prof-updated', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      window.electron.ipcRenderer.sendMessage('fetch-profs');
      notification.success({ message: 'تم تحديث الأستاذ ' });
    });
    window.electron.ipcRenderer.on('prof-deleted', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      setProfs((prev) => prev.filter((prof) => prof.id !== res));
      notification.success({ message: 'تم حذف الأستاذ ' });
    });
    window.electron.ipcRenderer.on('fetched-subjects', (arg: any) => {
      setSubjectsOptions(
        arg.data.map((subject: Subject) => ({
          label: subject.name,
          value: subject.id,
        })),
      );
    });
    window.electron.ipcRenderer.on('fetched-prof-classes', (res: any) => {
      setProfClasses(res.data);
      setOpenProfClassesModal(true);
      if (res.error) return notification.error({ message: res.error });
    });
    window.electron.ipcRenderer.sendMessage('fetch-subjects');
  }, []);
  useEffect(() => {
    window.electron.ipcRenderer.sendMessage('fetch-profs', {
      specialityFilter,
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('fetched-profs');
    };
  }, [specialityFilter]);
  useEffect(() => {
    window.electron.ipcRenderer.on('removed-prof-from-class', (res: any) => {
      if (res.error) return notification.error({ message: res.error });

      setProfClasses((prev: any) => prev.filter((c: any) => c.id !== res.data));
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('removed-prof-from-class');
    };
  }, [profClasses]);
  return (
    <div className={'professorsWrapper'} ref={containerRef}>
      <h1>الأساتذة</h1>
      <br />
      <Flex align="center" gap={10} className="toolbar">
        <Select
          className="speciality-filter"
          placeholder="الإختصاص"
          allowClear
          showSearch
          onChange={(value) => {
            setSpecialityFilter(value);
          }}
          options={subjectsOptions}
          filterOption={(inputValue, option) =>
            option?.label
              ?.toString()
              ?.toUpperCase()
              .indexOf(inputValue.toUpperCase()) !== -1
          }
        />
        <Button
          onClick={() => setOpenAddModal(true)}
          className="addBtn"
          type="default"
          icon={<PlusCircleOutlined />}
        >
          إضافة
        </Button>
      </Flex>
      <Table
        columns={columns}
        dataSource={profs}
        // pagination={{
        //   pageSize: 8,
        //   showTotal: (total) => `${total} ${total > 1 ? 'أساتذة' : 'أستاذ'}`,
        // }}
        pagination={false}
        locale={{ emptyText: 'أضف الأساتذة' }}
        footer={() => (
          <Typography.Text strong>
            {`${profs.length} ${profs.length > 1 ? 'أساتذة' : 'أستاذ'}`}
          </Typography.Text>
        )}
      />
      {openAddModal && (
        <Modal
          open={openAddModal}
          title="إضافة أستاذ"
          onCancel={() => {
            form.resetFields();
            setOpenAddModal(false);
            setTeachedSubjects([]);
          }}
          destroyOnClose
          getContainer={() => containerRef.current || document.body}
          footer={
            <Button onClick={() => form.submit()} type="primary">
              إضافة
            </Button>
          }
        >
          <Form className="prof-form" form={form} onFinish={handleAddProf}>
            <Form.Item
              label="إسم الأستاذ"
              name={'name'}
              required
              rules={[
                {
                  required: true,
                  message: 'الرجاء إدخال إسم الأستاذ',
                },
              ]}
            >
              <Input placeholder="إسم الأستاذ" />
            </Form.Item>
            <Form.Item
              label="الإختصاص"
              name={'specialityId'}
              required
              rules={[
                {
                  required: true,
                  message: 'الرجاء إدخال الإختصاص',
                },
              ]}
            >
              <Select
                placeholder="الإختصاص"
                allowClear
                showSearch
                onChange={(value) => {
                  let updatedTeachedSubjects = [...teachedSubjects];
                  updatedTeachedSubjects = updatedTeachedSubjects.filter(
                    (sub: number) => sub !== speciality,
                  );
                  if (!updatedTeachedSubjects.includes(value))
                    updatedTeachedSubjects.push(value);
                  setTeachedSubjects(updatedTeachedSubjects);
                  form.setFieldValue('subjectIds', updatedTeachedSubjects);
                  setSpeciality(value);
                }}
                options={subjectsOptions}
                filterOption={(inputValue, option) =>
                  option?.label
                    ?.toString()
                    ?.toUpperCase()
                    .indexOf(inputValue.toUpperCase()) !== -1
                }
              />
            </Form.Item>
            <Form.Item
              label="تاريخ الإنتداب"
              name={'recruitmentDate'}
              required
              rules={[
                {
                  required: true,
                  message: 'الرجاء إدخال تاريخ الإنتداب',
                },
              ]}
            >
              <DatePicker placeholder="تاريخ الإنتداب" />
            </Form.Item>
            <Form.Item label="الملاحظة" name={'observation'}>
              <Select
                allowClear
                placeholder="الملاحظة"
                options={[
                  { label: 'نائب', value: 'نائب' },
                  { label: 'تكملة', value: 'تكملة' },
                ]}
              />
            </Form.Item>
            {observation === 'تكملة' && (
              <Form.Item
                label="مؤسسة التكملة"
                name={'institution'}
                rules={[
                  {
                    required: true,
                    message: 'الرجاء إدخال مؤسسة التكملة',
                  },
                ]}
              >
                <Input placeholder="مؤسسة التكملة" />
              </Form.Item>
            )}
            <Form.Item
              label="المواد التي يدرسها"
              name={'subjectIds'}
              required
              rules={[
                {
                  required: true,
                  message: 'الرجاء إدخال المواد التي يدرسها',
                },
              ]}
            >
              <Select
                placeholder="المواد التي يدرسها"
                allowClear
                mode="multiple"
                showSearch
                value={teachedSubjects}
                onChange={(values) => {
                  setTeachedSubjects(values);
                }}
                options={subjectsOptions}
                filterOption={(inputValue, option) =>
                  option?.label
                    ?.toString()
                    ?.toUpperCase()
                    .indexOf(inputValue.toUpperCase()) !== -1
                }
              />
            </Form.Item>
          </Form>
        </Modal>
      )}
      {openProfClassesModal && (
        <Modal
          className="prof-classes-modal"
          open={openProfClassesModal}
          onCancel={() => setOpenProfClassesModal(false)}
          closable={true}
          title={
            <Title className="title" level={2}>
              أقسام الأستاذ
            </Title>
          }
          footer={false}
          width={'80%'}
        >
          <Table
            columns={classesColumns}
            dataSource={profClasses}
            pagination={false}
          />
        </Modal>
      )}
      {contextHolder}
    </div>
  );
};

export default Professors;
