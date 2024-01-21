import {
  App,
  Button,
  DatePicker,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Table,
  notification as notifications,
} from 'antd';
import { useEffect, useRef, useState } from 'react';
import { Professor, Subject } from '../utils/types';
import { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import {
  DeleteOutlined,
  EditOutlined,
  PlusCircleOutlined,
} from '@ant-design/icons';
import { DefaultOptionType } from 'antd/es/select';

export const Professors = () => {
  const [notification, contextHolder] = notifications.useNotification({
    maxCount: 1,
  });
  const [profs, setProfs] = useState<Professor[]>([]);
  const [specialityFilter, setSpecialityFilter] = useState(undefined);
  const [openAddModal, setOpenAddModal] = useState(false);
  const [idToEdit, setIdToEdit] = useState<number | null>(null);
  const [subjectsOptions, setSubjectsOptions] = useState<DefaultOptionType[]>(
    [],
  );
  const [teachedSubjects, setTeachedSubjects] = useState<number[]>([]);
  const [speciality, setSpeciality] = useState();
  const [form] = Form.useForm();
  const containerRef = useRef<HTMLDivElement>(null);
  const columns: ColumnsType<Professor> = [
    {
      key: 'name',
      title: 'الإسم و الّقب',
      dataIndex: 'name',
      align: 'right',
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
      render: (recruitmentDate) => dayjs(recruitmentDate).format('YY/MM/DD'),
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
        </Space>
      ),
      align: 'right',
    },
  ];
  const handleDeleteProf = (id: number) => {
    window.electron.ipcRenderer.sendMessage('delete-prof', id);
  };
  const handleAddProf = (data: any) => {
    let profPayload = {
      ...data,
      recruitmentDate: data.recruitmentDate.toISOString(),
    };
    delete profPayload.subjectIds;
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
    setOpenAddModal(false);
    setIdToEdit(null);
  };
  useEffect(() => {
    window.electron.ipcRenderer.on('fetched-profs', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      setProfs(JSON.parse(res));
      console.log(JSON.parse(res));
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
    window.electron.ipcRenderer.sendMessage('fetch-subjects');
  }, []);
  useEffect(() => {
    window.electron.ipcRenderer.sendMessage('fetch-profs', {
      specialityFilter,
    });
  }, [specialityFilter]);

  return (
    <div className={'professorsWrapper'} ref={containerRef}>
      <h1>الأساتذة</h1>
      <br />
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
      />{' '}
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
        dataSource={profs}
        pagination={{
          pageSize: 8,
          showTotal: (total) => `${total} ${total > 1 ? 'أساتذة' : 'أستاذ'}`,
        }}
        locale={{ emptyText: 'أضف الأساتذة' }}
      />
      {openAddModal && (
        <Modal
          open={openAddModal}
          title="إضافة أستاذ"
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
              <Input placeholder="الملاحظة" />
            </Form.Item>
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
      {contextHolder}
    </div>
  );
};

export default Professors;
