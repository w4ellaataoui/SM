import {
  Button,
  Flex,
  Modal,
  Select,
  Tooltip,
  Typography,
  notification,
} from 'antd';
import { DefaultOptionType } from 'antd/es/select';
import Table, { ColumnsType } from 'antd/es/table';
import Title from 'antd/es/typography/Title';
import dayjs from 'dayjs';
import { Key, useEffect, useState } from 'react';
import { DeleteOutlined } from '@ant-design/icons';
import Icon from '@ant-design/icons/lib/components/Icon';
import { Classroom, Prof } from '../public/img';
import { reversedSort, rtl } from '../utils/helpers';
import { Class, Level, Professor, Subject } from '../utils/types';

export const ProfDistribution = () => {
  const [notifications, contextHolder] = notification.useNotification({
    maxCount: 1,
    placement: 'topLeft',
  });
  const [selectedClass, setSelectedClass] = useState<number>();
  const [classDetails, setClassDetails] = useState<any>(null);

  const [openClassDetailsModal, setOpenClassDetailsModal] = useState(false);

  const [subjectsOptions, setSubjectsOptions] = useState<DefaultOptionType[]>(
    [],
  );
  const [profs, setProfs] = useState([]);

  const [selectedSubject, setSelectedSubject] = useState();
  const [selectedProf, setSelectedProf] = useState<Key | undefined>();
  const [selectedClasses, setSelectedClasses] = useState<Key[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [profClasses, setProfClasses] = useState<any>([]);
  const [openProfClassesModal, setOpenProfClassesModal] = useState(false);
  const columns: ColumnsType<any> = [
    {
      key: 'name',
      title: 'الإسم و الّقب',
      dataIndex: 'name',
      align: 'right',
      render: (_, record: any) => record.Prof.name,
    },
    {
      key: 'specialty',
      title: 'الإختصاص',
      align: 'right',
      render: (_, record: any) => record.Prof.speciality.name,
    },
    {
      key: 'actions',
      render: (_, record) => (
        <Button
          type="text"
          icon={
            <Tooltip title="لائحة الأقسام">
              <Icon component={() => <Classroom />}></Icon>
            </Tooltip>
          }
          onClick={(e) => {
            e.stopPropagation();
            handleViewClasses(record.Prof.id);
          }}
        />
      ),
      align: 'right',
    },
  ];
  const classesColumns: ColumnsType<Class> = [
    {
      key: 'name',
      title: 'الإسم',
      dataIndex: 'name',
      align: 'right',
      className: 'class-column',
    },
    {
      key: 'level',
      title: 'المستوى',
      align: 'right',
      dataIndex: 'Level',
      render: (level: Level) => level.name,
    },
    {
      key: 'actions',
      render: (_, record) => (
        <Flex>
          <Button
            onClick={(e) => {
              e.stopPropagation();
              viewProfessors(record.id);
            }}
            type="text"
            icon={<Icon component={() => <Prof />}></Icon>}
          />
        </Flex>
      ),
    },
  ];
  const profClassesColumns: ColumnsType<any> = [
    {
      key: 'name',
      title: 'الإسم',
      align: 'right',
      className: 'subject-column',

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
  const handleProfSelection = (selectedRowKeys: Key[]) => {
    setSelectedProf(selectedRowKeys[0]);
  };
  const handleClassSelection = (selectedRowKeys: Key[]) => {
    setSelectedClasses(selectedRowKeys);
  };
  const handleAssignProfToClass = () => {
    window.electron.ipcRenderer.sendMessage('assign-prof-to-classes', {
      subjectProfId: selectedProf,
      classes: selectedClasses,
    });
  };
  const assignedProfHandler = (res: any) => {
    if (res.error) return notifications.error({ message: res.error });
    notifications.success({ message: 'تم تعيين الأستاذ' });

    window.electron.ipcRenderer.sendMessage('fetch-unassigned-classes', {
      subjectId: selectedSubject,
    });
    setSelectedClasses([]);
  };
  const handleViewClasses = (profId: number) => {
    window.electron.ipcRenderer.sendMessage('fetch-prof-classes', { profId });
  };
  const handleRemoveAssignment = (id: number) => {
    window.electron.ipcRenderer.sendMessage('remove-prof-from-class', id);
  };
  const viewProfessors = (classId: number) => {
    setSelectedClass(classId);
    window.electron.ipcRenderer.sendMessage('fetch-class-profs', {
      classId,
    });
  };
  useEffect(() => {
    window.electron.ipcRenderer.on('fetched-active-subjects', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });

      setSubjectsOptions(
        res.map((subject: Subject) => ({
          label: subject.name,
          value: subject.id,
        })),
      );
      setSelectedSubject(res[0].id);
    });
    window.electron.ipcRenderer.on('fetched-profs-by-subject', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      setProfs(res.data);
    });
    window.electron.ipcRenderer.on('fetched-unassigned-classes', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      setClasses(res.data);
    });
    window.electron.ipcRenderer.on('fetched-prof-classes', (ress: any) => {
      setProfClasses(ress.data);
      setOpenProfClassesModal(true);
      if (ress.error) return notification.error({ message: ress.error });
    });
    window.electron.ipcRenderer.on('fetched-class-profs', (res: any) => {
      if (res.error) notification.error({ message: res.error });
      else {
        setClassDetails(res.data);
        setOpenClassDetailsModal(true);
      }
    });

    window.electron.ipcRenderer.sendMessage('fetch-active-subjects');
  }, []);
  useEffect(() => {
    if (!selectedSubject) return;

    window.electron.ipcRenderer.sendMessage('fetch-profs-by-subject', {
      subjectId: selectedSubject,
    });
    if (selectedSubject)
      window.electron.ipcRenderer.sendMessage('fetch-unassigned-classes', {
        subjectId: selectedSubject,
      });
    window.electron.ipcRenderer.on(
      'assigned-prof-to-class',
      assignedProfHandler,
    );
    return () => {
      window.electron.ipcRenderer.removeAllListeners('assigned-prof-to-class');
    };
  }, [selectedSubject]);
  useEffect(() => {
    window.electron.ipcRenderer.on('removed-prof-from-class', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      if (openProfClassesModal) {
        setProfClasses((prev: any) =>
          prev.filter((c: any) => c.id !== res.data),
        );
        window.electron.ipcRenderer.sendMessage('fetch-unassigned-classes', {
          subjectId: selectedSubject,
        });
      } else if (openClassDetailsModal) {
        console.log('refetchh');
        viewProfessors(selectedClass!);
      }
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('removed-prof-from-class');
    };
  }, [selectedClass, openProfClassesModal, openClassDetailsModal]);
  return (
    <div className="prof-distribution-wrapper">
      <Flex vertical className="sticky-bar">
        <Typography.Title level={5}>المادة </Typography.Title>
        <Select
          className="subject-select"
          size="large"
          placeholder="المادة"
          showSearch
          value={selectedSubject}
          onChange={(value) => {
            setSelectedSubject(value);
            setSelectedProf(undefined);
            setSelectedClasses([]);
          }}
          options={subjectsOptions}
          filterOption={(inputValue, option) =>
            option?.label
              ?.toString()
              ?.toUpperCase()
              .indexOf(inputValue.toUpperCase()) !== -1
          }
        />
      </Flex>

      <Typography.Title level={5}>الأساتذة</Typography.Title>

      <Table
        className="profs-table"
        size="small"
        columns={columns}
        dataSource={profs}
        rowKey="id"
        rowSelection={{
          type: 'radio',
          onChange: handleProfSelection,
          selectedRowKeys: selectedProf ? [selectedProf] : [],
        }}
        onRow={(row: any) => ({ onClick: () => setSelectedProf(row.id) })}
        pagination={false}
      />
      <Flex justify="space-between" align="center" className="assign-bar">
        <Typography.Title level={5}>الأقسام</Typography.Title>
        <Button
          className="assign-btn"
          type="primary"
          disabled={!selectedProf || !selectedClasses?.length}
          onClick={handleAssignProfToClass}
        >
          تعيين
        </Button>
      </Flex>

      <Table
        className="classes-table"
        columns={classesColumns}
        size="small"
        dataSource={classes}
        rowKey="id"
        rowSelection={{
          onChange: handleClassSelection,
          selectedRowKeys: selectedClasses,
        }}
        onRow={(row: any) => ({
          onClick: () => {
            selectedClasses.includes(row.id)
              ? setSelectedClasses((prev) =>
                  prev?.filter((id: Key) => id !== row.id),
                )
              : setSelectedClasses((prev) => prev?.concat(row.id));
          },
        })}
        pagination={false}
      />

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
            columns={profClassesColumns}
            dataSource={profClasses}
            pagination={false}
          />
        </Modal>
      )}
      {openClassDetailsModal && (
        <Modal
          className="class-details-modal"
          open={openClassDetailsModal}
          onCancel={() => setOpenClassDetailsModal(false)}
          closable={true}
          title={
            <Title className="title" level={2}>
              أساتذة القسم
            </Title>
          }
          footer={false}
          width={'80%'}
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
      {contextHolder}
    </div>
  );
};

export default ProfDistribution;
