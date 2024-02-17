import { Flex, Select, Space, Tag, Typography, notification } from 'antd';
import { useEffect, useState } from 'react';
import { Level, Subject } from '../utils/types';
type SubjectToPass = {
  id: number; //levelSubjectId (to create exams)
  Subject: Subject;
  examDuration1: number;
  examDuration2: number;
  examDuration3: number;
};
const Calendar = () => {
  const [subjectsToPass, setSubjectsToPass] = useState<SubjectToPass[]>();
  const [trimester, setTrimester] = useState(1);
  const [selectedLevel, setSelectedLevel] = useState<number>();
  const [levels, setLevels] = useState<Level[]>([]);

  const [notifications, contextHolder] = notification.useNotification({
    maxCount: 1,
    rtl: true,
  });
  useEffect(() => {
    window.electron.ipcRenderer.sendMessage('fetch-levels', {
      activeOnly: true,
    });
    window.electron.ipcRenderer.on('fetched-levels', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      setLevels(res.levels);
      if (res.levels.length) setSelectedLevel(res.levels[0].id);
    });
    window.electron.ipcRenderer.on('fetched-subjects-by-level', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      setSubjectsToPass(res.data);
    });
  }, []);
  useEffect(() => {
    if (selectedLevel !== undefined)
      window.electron.ipcRenderer.sendMessage('fetch-subjects-by-level', {
        levelId: selectedLevel,
      });
  }, [selectedLevel]);
  console.log('hi', subjectsToPass);
  return (
    <div className="calendar-page">
      <Space className="trimester-section">
        <Typography.Text> رزنامة:</Typography.Text>
        <Select
          value={trimester}
          options={[
            {
              label: 'الثلاثي الأول',
              value: 1,
            },
            {
              label: 'الثلاثي الثاني',
              value: 2,
            },
            {
              label: 'الثلاثي الثالث',
              value: 3,
            },
          ]}
          onChange={(val) => setTrimester(val)}
        />
      </Space>
      <Flex gap={20}>
        <div className="languages-panel">
          <Select
            value={selectedLevel}
            onChange={(value) => setSelectedLevel(value)}
            options={levels.map((level) => ({
              value: level.id,
              label: level.name,
            }))}
          />
          <Flex vertical gap={10}>
            {subjectsToPass?.map((subjectToPass) => (
              <Tag key={subjectToPass.id} className="subject" color="cyan">
                {subjectToPass.Subject.name}
              </Tag>
            ))}
          </Flex>
        </div>
        <div className="calendar-wrapper">calendar</div>
      </Flex>
      {contextHolder}
    </div>
  );
};

export default Calendar;
