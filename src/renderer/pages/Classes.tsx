import { InputNumber, Table, notification } from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';
import { Class, Level } from '../utils/types';
import { debounce } from '../utils/helpers';
const Classes = () => {
  const [classes, setClasses] = useState<Class[]>([]);
  const [notifications, contextHolder] = notification.useNotification({
    maxCount: 1,
  });
  const columns: ColumnsType<Class> = [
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
      title: 'الحجم',
      dataIndex: 'size',
      align: 'right',
      render: (size, record) => (
        <InputNumber
          onChange={(value) => handleSizeChange(value, record)}
          defaultValue={size}
          placeholder="الحجم"
        />
      ),
    },
  ];
  const handleSizeChange = debounce((value: number, record: Class) => {
    window.electron.ipcRenderer.sendMessage('update-class-size', {
      id: record.id,
      size: value,
    });
  }, 1000);
  const reversedSort = (first: Class, second: Class) => {
    const reversedFirst = first.name.split('').reverse().join('');
    const reversedSecond = second.name.split('').reverse().join('');
    return reversedFirst.localeCompare(reversedSecond);
  };
  useEffect(() => {
    window.electron.ipcRenderer.on('fetched-classes', (res: any) => {
      setClasses(res.data.sort(reversedSort));
    });
    window.electron.ipcRenderer.on('updated-class-size', (res: any) => {
      if (res.error) notifications.error({ message: res.error });
      else {
        notifications.success({ message: 'تم تغيير حجم القسم', duration: 2 });
      }
    });
    window.electron.ipcRenderer.sendMessage('fetch-classes');
  }, []);

  return (
    <div className={'classesWrapper'}>
      <h1>اللأقسام</h1>
      <br />
      <Table
        columns={columns}
        dataSource={classes}
        locale={{
          emptyText: 'الرجاء تحديد المستويات أوّلا',
        }}
        pagination={{ pageSize: 8, showTotal: (total) => `${total} أقسام` }}
      />
      {contextHolder}
    </div>
  );
};

export default Classes;
