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
import Icon from '@ant-design/icons/lib/components/Icon';
import Title from 'antd/es/typography/Title';
import { rtl } from '../utils/helpers';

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
                <Icon
                  component={() => (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      enable-background="new 0 0 256 256"
                      viewBox="0 0 256 256"
                      width="25px"
                      height="25px"
                    >
                      <path
                        fill="#BAC0CE"
                        d="M95.687 253.5L95.687 253.5c-3.381 0-6.122-2.741-6.122-6.122V59.025h12.245v188.352C101.81 250.759 99.068 253.5 95.687 253.5zM159.293 253.5L159.293 253.5c-3.381 0-6.122-2.741-6.122-6.122V59.025h12.245v188.352C165.415 250.759 162.674 253.5 159.293 253.5z"
                      ></path>
                      <path
                        fill="#FF9A5C"
                        d="M71.053 18.2l2.771 45.418c.446 7.311 6.505 13.012 13.83 13.012h80.691c7.325 0 13.384-5.701 13.83-13.012l2.771-45.418c.486-7.969-5.846-14.7-13.83-14.7H84.883C76.899 3.5 70.567 10.23 71.053 18.2zM220.389 134.951H35.611c-3.589 0-6.498-2.909-6.498-6.498v0c0-3.589 2.909-6.498 6.498-6.498h184.779c3.589 0 6.498 2.909 6.498 6.498v0C226.887 132.042 223.978 134.951 220.389 134.951z"
                      ></path>
                      <rect
                        width="156.472"
                        height="27.732"
                        x="50.023"
                        y="134.951"
                        fill="#FF9A5C"
                      ></rect>
                      <path
                        fill="#83DEFF"
                        d="M128 121.955H64.243c-2.936 0-5.316-2.38-5.316-5.316v0c0-2.936 2.38-5.316 5.316-5.316H128V121.955zM191.757 121.955H128v-10.632h63.757c2.936 0 5.316 2.38 5.316 5.316v0C197.073 119.575 194.693 121.955 191.757 121.955z"
                      ></path>
                      <path
                        fill="#EDF9FC"
                        d="M128 111.323H66.435V96.697h46.939C121.452 96.697 128 103.245 128 111.323L128 111.323zM128 111.323h61.565V96.697h-46.939C134.548 96.697 128 103.245 128 111.323L128 111.323z"
                      ></path>
                      <path
                        fill="#FF9A5C"
                        d="M71.053,18.2l2.771,45.418c0.446,7.311,6.505,13.012,13.83,13.012h80.691
            c7.325,0,13.384-5.701,13.83-13.012l2.771-45.418c0.486-7.969-5.846-14.7-13.83-14.7H84.883C76.899,3.5,70.567,10.23,71.053,18.2z
            "
                      ></path>
                      <path
                        fill="#EDF9FC"
                        d="M169.041,63.735c-1.546,0-2.636-1.286-2.551-2.704c0.082-1.398,1.306-2.48,2.694-2.388
              c1.409,0.081,2.48,1.296,2.399,2.704C171.5,62.684,170.378,63.735,169.041,63.735z M169.531,55.592c-0.052,0-0.103,0-0.153-0.01
              c-1.471-0.088-2.48-1.343-2.398-2.694l2.183-35.653c0.082-1.398,1.295-2.48,2.694-2.388c1.408,0.082,2.48,1.296,2.399,2.704
              l-2.173,35.643C172,54.541,170.877,55.592,169.531,55.592z"
                      ></path>
                      <path
                        fill="#FF8F57"
                        d="M94.232 63.617L91.461 18.2c-.486-7.969 5.846-14.7 13.83-14.7H84.883c-7.984 0-14.316 6.73-13.83 14.7l2.771 45.418c.446 7.311 6.505 13.012 13.83 13.012h20.408C100.738 76.629 94.679 70.928 94.232 63.617zM51.562 128.453c0-3.589 2.909-6.498 6.498-6.498H35.611c-3.589 0-6.498 2.909-6.498 6.498s2.909 6.498 6.498 6.498H58.06C54.471 134.951 51.562 132.042 51.562 128.453z"
                      ></path>
                      <path
                        fill="#FF9A5C"
                        d="M220.389,134.951H35.611c-3.589,0-6.498-2.909-6.498-6.498v0c0-3.589,2.909-6.498,6.498-6.498h184.779
            c3.589,0,6.498,2.909,6.498,6.498v0C226.887,132.042,223.978,134.951,220.389,134.951z"
                      ></path>
                      <path
                        fill="#FF8F57"
                        d="M38.737,134.951v112.906c0,3.116,2.526,5.643,5.643,5.643c3.116,0,5.643-2.526,5.643-5.643V134.951H38.737
            z"
                      ></path>
                      <path
                        fill="#FF9A5C"
                        d="M206.495,134.951v112.906c0,3.116,2.526,5.643,5.643,5.643l0,0c3.116,0,5.643-2.526,5.643-5.643V134.951
            H206.495z"
                      ></path>
                      <path
                        fill="#FCC6AE"
                        d="M176.945,174.829H79.055c-3.354,0-6.073-2.719-6.073-6.073v0c0-3.354,2.719-6.073,6.073-6.073h97.889
            c3.354,0,6.073,2.719,6.073,6.073v0C183.017,172.11,180.298,174.829,176.945,174.829z"
                      ></path>
                      <path
                        fill="none"
                        stroke="#384249"
                        stroke-dasharray="300 15 300"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-miterlimit="10"
                        stroke-width="5"
                        d="
            M184.947,18.2l-2.771,45.418c-0.446,7.311-6.505,13.012-13.83,13.012H87.654c-7.325,0-13.384-5.701-13.83-13.012L71.053,18.2
            c-0.486-7.969,5.846-14.7,13.83-14.7h86.234C179.101,3.5,185.433,10.23,184.947,18.2z"
                      ></path>
                      <path
                        fill="none"
                        stroke="#384249"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-miterlimit="10"
                        stroke-width="5"
                        d="M220.389 134.951H35.611c-3.589 0-6.498-2.909-6.498-6.498v0c0-3.589 2.909-6.498 6.498-6.498h184.779c3.589 0 6.498 2.909 6.498 6.498v0C226.887 132.042 223.978 134.951 220.389 134.951zM128 121.955H64.243c-2.936 0-5.316-2.38-5.316-5.316v0c0-2.936 2.38-5.316 5.316-5.316H128V121.955zM191.757 121.955H128v-10.632h63.757c2.936 0 5.316 2.38 5.316 5.316v0C197.073 119.575 194.693 121.955 191.757 121.955zM128 111.323H66.435V96.697h46.939C121.452 96.697 128 103.245 128 111.323L128 111.323zM128 111.323h61.565V96.697h-46.939C134.548 96.697 128 103.245 128 111.323L128 111.323z"
                      ></path>
                      <rect
                        width="12.245"
                        height="20.068"
                        x="89.565"
                        y="76.629"
                        fill="none"
                        stroke="#384249"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-miterlimit="10"
                        stroke-width="5"
                      ></rect>
                      <rect
                        width="12.245"
                        height="20.068"
                        x="153.17"
                        y="76.629"
                        fill="none"
                        stroke="#384249"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-miterlimit="10"
                        stroke-width="5"
                      ></rect>
                      <path
                        fill="none"
                        stroke="#384249"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-miterlimit="10"
                        stroke-width="5"
                        d="M176.945 174.829H79.055c-3.354 0-6.073-2.719-6.073-6.073v0c0-3.354 2.719-6.073 6.073-6.073h97.889c3.354 0 6.073 2.719 6.073 6.073v0C183.017 172.11 180.298 174.829 176.945 174.829zM38.737 134.951v112.906c0 3.116 2.526 5.643 5.643 5.643 3.116 0 5.643-2.526 5.643-5.643V134.951H38.737zM206.495 134.951v112.906c0 3.116 2.526 5.643 5.643 5.643l0 0c3.116 0 5.643-2.526 5.643-5.643V134.951H206.495z"
                      ></path>
                      <rect
                        width="156.472"
                        height="27.732"
                        x="50.023"
                        y="134.951"
                        fill="none"
                        stroke="#384249"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-miterlimit="10"
                        stroke-width="5"
                      ></rect>
                      <path
                        fill="none"
                        stroke="#384249"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-miterlimit="10"
                        stroke-width="5"
                        d="M89.565 174.829c0 6.753 0 65.775 0 72.549 0 3.381 2.741 6.122 6.122 6.122s6.122-2.741 6.122-6.122c0-6.741 0-65.813 0-72.549H89.565zM153.17 174.829c0 6.753 0 65.775 0 72.549 0 3.381 2.741 6.122 6.122 6.122s6.122-2.741 6.122-6.122c0-6.741 0-65.813 0-72.549H153.17z"
                      ></path>
                    </svg>
                  )}
                ></Icon>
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
