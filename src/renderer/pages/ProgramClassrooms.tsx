import { useEffect, useState } from 'react';
import {
  Alert,
  Flex,
  notification as notifications,
  Select,
  Table,
  Typography,
} from 'antd';
import { ColumnsType } from 'antd/es/table';
import { customRTLCompareLevels } from '../utils/helpers';
import dayjs from 'dayjs';
export const ProgramClassrooms = () => {
  const [examsDays, setExamsDays] = useState([]);
  const [examsPerLevel, setExamsPerLevel] = useState([]);
  console.log('ee', examsPerLevel);
  const [availableClassrooms, setAvailableClassrooms] = useState([]);
  const [notification, contextHolder] = notifications.useNotification({
    maxCount: 1,
    placement: 'topLeft',
  });
  const handleLoadAvailableClassrooms = (
    isDropdownOpen: boolean,
    exam: any,
  ) => {
    if (isDropdownOpen) {
      window.electron.ipcRenderer.sendMessage(
        'fetch-available-classrooms',
        exam.startDate,
        exam.endDate,
      );
    }
  };
  const handleAssignClassroom = (
    classroomId: number | undefined,
    examId: number,
  ) => {
    console.log(classroomId);
    window.electron.ipcRenderer.sendMessage(
      'assign-classroom',
      examId,
      classroomId || null,
    );
  };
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
    examsDays.map((day: string) => ({
      key: day,
      label: day,
      title: day,
      align: 'right',
      className: 'exams-cell',
      render: (col: any, record: any) => {
        const groupedExams = groupExamsBySubject(
          record.exams.filter(
            (exam: any) =>
              dayjs(exam.startDate).format('MM/DD') === day.split(' ')[0],
          ),
        );
        return (
          <Flex className="sessions-list" vertical align="flex-start">
            {Object.entries(groupedExams).map(
              ([session, exams]: [any, any]) => {
                return (
                  <Flex className="session-wrapper">
                    <Flex
                      justify="center"
                      align="center"
                      className="session-name"
                      gap={10}
                      title={session}
                    >
                      {session}
                    </Flex>
                    <Flex className="exams-list" vertical>
                      {exams.map((exam: any) => (
                        <Flex className="exam" gap={10} align="center">
                          <Typography.Text className="class-name">
                            {exam.groupId ? exam.Group.name : exam.Class.name}
                          </Typography.Text>
                          <Select
                            defaultValue={exam.classroom?.name}
                            showSearch
                            onDropdownVisibleChange={(open) =>
                              handleLoadAvailableClassrooms(open, exam)
                            }
                            allowClear
                            onChange={(value) =>
                              handleAssignClassroom(value, exam.id)
                            }
                            options={availableClassrooms.map(
                              (classroom: any) => ({
                                label: classroom.name,
                                value: classroom.id,
                              }),
                            )}
                            filterOption={(inputValue, option) =>
                              option?.label
                                ?.toString()
                                ?.toUpperCase()
                                .indexOf(inputValue.toUpperCase()) !== -1
                            }
                            placeholder="القاعة"
                          />
                        </Flex>
                      ))}
                    </Flex>
                  </Flex>
                );
              },
            )}
          </Flex>
        );
      },
    })),
  );
  const groupExamsBySubject = (exams: any) => {
    // Grouping exams by startDate
    return exams.reduce((acc: any, session: any) => {
      const subject = `${session.LevelSubject.Subject.name}\n ${dayjs.utc(session.endDate).format('HH:mm')}-${dayjs.utc(session.startDate).format('HH:mm')}`;
      if (!acc[subject]) {
        acc[subject] = [];
      }
      acc[subject].push(session);
      return acc;
    }, {});
  };
  useEffect(() => {
    window.electron.ipcRenderer.sendMessage('fetch-all-exams', {
      groupedByLevel: true,
    });

    window.electron.ipcRenderer.on(
      'fetched-available-classrooms',
      (res: any) => {
        if (res.error) return notification.error({ message: res.error });
        setAvailableClassrooms(res.data);
      },
    );
    window.electron.ipcRenderer.on('assigned-classroom', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
    });
    window.electron.ipcRenderer.on('fetched-all-exams', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      setExamsDays(res.examsDays);
      //! needs testing : when we change calendar this might not re-run resulting in <alert></alert>
      setExamsPerLevel(res.exams);
      console.log('rerun', res);
      return () => {
        window.electron.ipcRenderer.removeAllListeners('fetched-all-exams');
      };
    });
  }, []);
  return (
    <div className="program-classrooms">
      {!!examsPerLevel.length ? (
        <Table
          columns={columns}
          dataSource={examsPerLevel.sort(customRTLCompareLevels)}
          bordered
          pagination={false}
          scroll={{ x: '100%' }}
        />
      ) : (
        <Alert
          type="warning"
          showIcon
          message="الرجاء برمجة رزنامة الاسبوع المغلق أولاً"
        />
      )}
      {contextHolder}
    </div>
  );
};
