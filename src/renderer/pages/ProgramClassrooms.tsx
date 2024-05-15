import { useEffect, useState } from 'react';
import { Flex, notification as notifications, Table, Typography } from 'antd';
import { ColumnsType } from 'antd/es/table';
import { customRTLCompareLevels } from '../utils/helpers';
import dayjs from 'dayjs';
export const ProgramClassrooms = () => {
  const [examsDays, setExamsDays] = useState([]);
  const [examsPerLevel, setExamsPerLevel] = useState([]);
  const [notification, contextHolder] = notifications.useNotification({
    maxCount: 1,
    placement: 'topLeft',
  });
  const columns: ColumnsType<any> = [
    {
      key: 'level',
      label: 'المستوى',
      title: 'المستوى',
      align: 'right' as any,

      render: (_: any, record: any) => {
        return record.exams[0].Class.Level.name;
      },
    },
  ].concat(
    examsDays.map((day) => ({
      key: day,
      label: day,
      title: day,
      align: 'right',
      className: 'exams-cell',
      render: (_: any, record: any) => {
        return (
          <Flex className="exams-list" vertical gap={10}>
            {record.exams.map((exam: any) => (
              <Flex className="exam" align="center" gap={10}>
                <Flex vertical gap={5} align="flex-start">
                  <Typography.Text className="class-name">
                    {exam.groupId ? exam.Group.name : exam.Class.name}
                  </Typography.Text>
                  <Typography.Text>
                    {exam.LevelSubject.Subject.name}
                  </Typography.Text>
                </Flex>
                <Typography.Text className="time">
                  {` ${dayjs.utc(exam.startDate).format('HH:mm')} إلى ${dayjs.utc(exam.endDate).format('HH:mm')}`}
                </Typography.Text>
              </Flex>
            ))}
          </Flex>
        );
      },
    })),
  );
  useEffect(() => {
    window.electron.ipcRenderer.sendMessage('fetch-all-exams');

    window.electron.ipcRenderer.on('fetched-all-exams', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      setExamsDays(res.examsDays);
      setExamsPerLevel(res.exams);
      console.log(res);
    });
  }, []);
  return (
    <div className="program-classrooms">
      <Table
        columns={columns}
        dataSource={examsPerLevel.sort(customRTLCompareLevels)}
        bordered
      />
      {contextHolder}
    </div>
  );
};
