import {
  App,
  Button,
  Checkbox,
  Flex,
  InputNumber,
  Modal,
  Space,
  Table,
  Tooltip,
  Typography,
  notification,
} from 'antd';
import { ColumnsType } from 'antd/es/table';
import Title from 'antd/es/typography/Title';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { DeleteOutlined } from '@ant-design/icons';
import Icon from '@ant-design/icons/lib/components/Icon';
import { Prof } from '../public/img';
import { debounce, reversedSort } from '../utils/helpers';
import { Class, Level } from '../utils/types';

export const Classes = () => {
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClass, setSelectedClass] = useState<number>();
  const [classDetails, setClassDetails] = useState<any>(null);
  const [openClassDetailsModal, setOpenClassDetailsModal] = useState(false);
  const { notification } = App.useApp();

  const handleRemoveAssignment = (id: number) => {
    console.log('aaa', id);
    window.electron.ipcRenderer.sendMessage('remove-prof-from-class', id);
  };
  const profsColumns: ColumnsType<any> = [
    {
      key: 'subjet',
      title: 'المادة',
      align: 'right',
      render: (_, record) => record.Subject?.name,
    },
    {
      key: 'name',
      title: 'الإسم و الّقب',
      align: 'right',
      render: (_, record) => record.Prof?.name,
    },
    {
      key: 'specialty',
      title: 'الإختصاص',
      align: 'right',
      render: (_, record) => record.Prof?.speciality?.name,
    },
    {
      key: 'recruitmentDate',
      title: 'تاريخ الإنتداب',
      dataIndex: 'recruitmentDate',
      align: 'right',
      render: (_, record) =>
        dayjs(record.Prof?.recruitmentDate).format('YY/MM/DD'),
    },
    {
      key: 'actions',
      align: 'left',
      render: (_, record) => (
        <Tooltip title="حذف من اللائحة" autoAdjustOverflow>
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={() =>
              Modal.confirm({
                title: ' هل أنت متأكد؟ ',
                type: 'warn',
                onOk: () => handleRemoveAssignment(record.Teaches.id),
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

  const handleSizeChange = debounce((value: number, record: Class) => {
    window.electron.ipcRenderer.sendMessage('update-class-size', {
      id: record.id,
      size: value,
    });
  }, 1000);
  const handleChangeGroupSizes = (record: Class) => {
    window.electron.ipcRenderer.sendMessage('change-groups-sizes', {
      classId: record.id,
      groups: record.groups,
    });
  };
  const viewProfessors = (classId: number) => {
    setSelectedClass(classId);
    window.electron.ipcRenderer.sendMessage('fetch-class-profs', {
      classId,
    });
  };
  const handleDividedChange = (divided: boolean, record: Class) => {
    const revertCheckbox = () => {
      const checkBox = document
        .getElementById(`toggle-wrapper-${record.id}`)
        ?.querySelector('.ant-checkbox');
      const input = checkBox?.querySelector(
        '.ant-checkbox-input',
      ) as HTMLInputElement | null;
      if (!divided) {
        checkBox?.classList.add('ant-checkbox-checked');
        if (input) input.checked = true;
      } else {
        checkBox?.classList.remove('ant-checkbox-checked');
        if (input) input.checked = false;
      }
    };
    const send = () =>
      window.electron.ipcRenderer.sendMessage('toggle-class-groups', {
        classId: record.id,
        divided,
      });
    Modal.confirm({
      title: 'هل أنت متأكد؟',
      content: 'قد يتم تعديل بعض الاختبارات المرتبطة بهذا القسم.',
      okText: 'تأكيد',
      cancelText: 'رجوع',
      maskClosable: true,
      onOk: send,
      onCancel: revertCheckbox,
    });
  };
  const columns: ColumnsType<Class & { changed?: boolean }> = [
    {
      key: 'name',
      title: 'الإسم',
      dataIndex: 'name',
      align: 'right',
    },
    {
      key: 'level',
      title: 'المستوى',
      align: 'right',
      dataIndex: 'Level',
      render: (level: Level) => level.name,
    },
    {
      key: 'size',
      title: 'عدد التلاميذ',
      dataIndex: 'size',
      align: 'right',
      render: (size, record) => (
        <InputNumber
          onChange={(value) => handleSizeChange(value, record)}
          defaultValue={size}
          placeholder="العدد"
        />
      ),
    },
    {
      key: 'divided',
      title: 'نظام أفواج',
      dataIndex: 'divided',
      align: 'right',
      render: (divided, record) =>
        record.size && (
          <Space id={`toggle-wrapper-${record.id}`}>
            <Checkbox
              onChange={(e) => handleDividedChange(e.target.checked, record)}
              defaultChecked={divided}
            />
            {!!record.groups.length && (
              <>
                <Flex gap={10} align="center">
                  <Typography.Text>فوج 1 :</Typography.Text>
                  <InputNumber
                    value={record.groups[0].size}
                    min={1}
                    max={record.size! - 1}
                    onChange={(value) => {
                      if (!value) return;
                      setClasses(
                        classes.map((c) =>
                          c.id === record.id
                            ? {
                                ...c,
                                groups: [
                                  {
                                    ...record.groups[0],
                                    size: value || 0,
                                  },
                                  {
                                    ...record.groups[1],
                                    size: record.size! - value,
                                  },
                                ],
                                changed: true,
                              }
                            : c,
                        ),
                      );
                    }}
                  />
                </Flex>
                <Flex gap={10} align="center">
                  <Typography.Text>فوج 2 :</Typography.Text>
                  <InputNumber
                    value={record.groups[1]?.size}
                    max={record.size! - 1}
                    onChange={(value) => {
                      if (!value) return;
                      setClasses(
                        classes.map((c) =>
                          c.id === record.id
                            ? {
                                ...c,
                                groups: [
                                  {
                                    ...record.groups[0],
                                    size: record.size! - value,
                                  },
                                  {
                                    ...record.groups[1],
                                    size: value || 0,
                                  },
                                ],
                                changed: true,
                              }
                            : c,
                        ),
                      );
                    }}
                  />
                </Flex>
                <Button
                  disabled={!record.changed}
                  type="primary"
                  onClick={() => handleChangeGroupSizes(record)}
                >
                  حفظ
                </Button>
              </>
            )}
          </Space>
        ),
    },
    {
      key: 'profs',
      title: 'الأساتذة',
      align: 'center',
      render: (_, record) => (
        <Button
          onClick={() => viewProfessors(record.id)}
          type="text"
          icon={<Icon component={() => <Prof />} />}
        />
      ),
    },
  ];
  useEffect(() => {
    window.electron.ipcRenderer.on('fetched-classes', (res: any) => {
      setClasses(res.data);
    });
    window.electron.ipcRenderer.on('updated-class-size', (res: any) => {
      if (res.error) notification.error({ message: res.error });
      else {
        setClasses((prev) =>
          prev.map((c) =>
            c.id === res.class.id
              ? {
                  ...c,
                  size: res.class.size,
                  groups: res.updatedGroup
                    ? c.groups.map((group) =>
                        group.id === res.updatedGroup.id
                          ? { ...group, size: res.updatedGroup.size }
                          : {
                              ...group,
                              size: res.class.size - res.updatedGroup.size,
                            },
                      )
                    : c.groups,
                }
              : c,
          ),
        );
        notification.success({ message: 'تم تغيير حجم القسم', duration: 2 });
      }
    });
    window.electron.ipcRenderer.on('fetched-class-profs', (res: any) => {
      if (res.error) notification.error({ message: res.error });
      else {
        setClassDetails(res.data);
        setOpenClassDetailsModal(true);
      }
    });
    window.electron.ipcRenderer.on('toggled-class-groups', (res: any) => {
      if (res.error) notification.error({ message: res.error });
      else window.electron.ipcRenderer.sendMessage('fetch-classes');
    });
    window.electron.ipcRenderer.on('changed-groups-sizes', (res: any) => {
      if (res.error) notification.error({ message: res.error });
      else {
        setClasses((prev) =>
          prev.map((c) =>
            c.id === res.classId ? { ...c, changed: false } : c,
          ),
        );
      }
    });
    window.electron.ipcRenderer.sendMessage('fetch-classes');
  }, []);
  useEffect(() => {
    window.electron.ipcRenderer.on('removed-prof-from-class', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      viewProfessors(selectedClass!);
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('removed-prof-from-class');
    };
  }, [selectedClass]);
  return (
    <div className="classesWrapper">
      <h1>اللأقسام</h1>
      <br />
      <Table
        columns={columns}
        dataSource={classes}
        locale={{
          emptyText: 'الرجاء تحديد المستويات أوّلا',
        }}
        // pagination={{
        //   pageSize: 20,
        //   showTotal: (total) => `${total} قسم`,
        // }}
        pagination={false}
        footer={() => (
          <Typography.Text strong>{`${classes.length} قسم`}</Typography.Text>
        )}
        rowKey="id"
      />
      {openClassDetailsModal && (
        <Modal
          className="class-details-modal"
          open={openClassDetailsModal}
          onCancel={() => setOpenClassDetailsModal(false)}
          closable
          title={
            <Title className="title" level={2}>
              أساتذة القسم
            </Title>
          }
          footer={false}
          width="80%"
        >
          <Title level={5} className="name">
            <span className="label">{`${classDetails.name}  `}</span>
            :اللإسم
          </Title>

          <Title level={5}>
            عدد التلاميد:
            <span className="label">{` ${classDetails.size || ' '}`}</span>
          </Title>

          <Table
            columns={profsColumns}
            dataSource={classDetails?.teachedBy}
            pagination={false}
          />
        </Modal>
      )}
    </div>
  );
};

export default Classes;
