import { Button, Select, Typography, notification } from 'antd';
import { DefaultOptionType } from 'antd/es/select';
import Table, { ColumnsType } from 'antd/es/table';
import { Key, useEffect, useState } from 'react';
import { Class, Level, Professor, Subject } from '../utils/types';
import { reversedSort } from '../utils/helpers';

export const ProfDistribution = () => {
  const [notifications, contextHolder] = notification.useNotification({
    maxCount: 1,
    placement: 'topLeft',
  });
  const [subjectsOptions, setSubjectsOptions] = useState<DefaultOptionType[]>(
    [],
  );
  const [profs, setProfs] = useState([]);

  const [selectedSubject, setSelectedSubject] = useState();
  const [selectedProf, setSelectedProf] = useState<Key | undefined>();
  const [selectedClasses, setSelectedClasses] = useState<Key[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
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
  ];
  const classesColumns: ColumnsType<Class> = [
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

  return (
    <div className="prof-distribution-wrapper">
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
      <Typography.Title level={5}>الأساتذة</Typography.Title>

      <Table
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
      <Typography.Title level={5}>الأقسام</Typography.Title>

      <Table
        columns={classesColumns}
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
      <Button
        className="assign-btn"
        type="primary"
        disabled={!selectedProf || !selectedClasses?.length}
        onClick={handleAssignProfToClass}
      >
        تعيين
      </Button>
      {contextHolder}
    </div>
  );
};

export default ProfDistribution;
