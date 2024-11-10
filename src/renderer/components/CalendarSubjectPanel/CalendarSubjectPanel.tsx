import { Flex, notification, Select, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { FC, useEffect, useRef, useState } from 'react';
import { Level, Subject } from '../../utils/types';
import { colors } from '../../utils/constants';
import { Draggable } from '@fullcalendar/interaction';

type SubjectToPass = {
  id: number; //levelSubjectId (to create exams)
  Subject: Subject;
  examDuration1: number;
  examDuration2: number;
  examDuration3: number;
};
type CalendarSubjectPanelProps = {
  plannedExams: number[];
  trimester: string;
  levels: Level[];
};
export const CalendarSubjectPanel: FC<CalendarSubjectPanelProps> = ({
  plannedExams,
  trimester,
  levels,
}) => {
  const [notifications] = notification.useNotification({
    maxCount: 1,
    rtl: true,
    placement: 'topLeft',
  });
  const [selectedLevelId, setSelectedLevelId] = useState(levels[0]?.id || 1);
  const selectedLevel = levels.find((lvl) => lvl.id === selectedLevelId);
  const examsContainer = useRef<any>();

  const [subjectsToPass, setSubjectsToPass] = useState<SubjectToPass[]>();

  const trimesterOptions = [
    {
      label: 'الثلاثي الأول',
      value: 'الثلاثي الأول',
      title: '1',
    },
    {
      label: 'الثلاثي الثاني',
      value: 'الثلاثي الثاني',
      title: '2',
    },
    {
      label: 'الثلاثي الثالث',
      value: 'الثلاثي الثالث',
      title: '3',
    },
  ];
  const getDuration = (duration: number) => {
    if (!duration) return '01:00';
    const hours = Math.floor(duration);
    const mins = 60 * (duration - hours);
    return dayjs
      .duration({
        hours,
        minutes: mins,
      })
      .format('HH:mm');
  };
  useEffect(() => {
    window.electron.ipcRenderer.on('fetched-subjects-by-level', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      setSubjectsToPass(res.data);
    });
  }, []);

  useEffect(() => {
    if (selectedLevelId !== undefined)
      window.electron.ipcRenderer.sendMessage('fetch-subjects-by-level', {
        levelId: selectedLevelId,
      });
  }, [selectedLevelId]);
  useEffect(() => {
    //to make sure items are draggable
    new Draggable(examsContainer.current, {
      itemSelector: '.subject',
    });
  }, [levels]);
  return (
    <div className="subjects-panel">
      <Typography.Text className="total-groups">
        {`  مجموع أقسام / أفواج  ${selectedLevel?.name} :`}
        <Typography.Text strong>{selectedLevel?.totalGroups}</Typography.Text>
      </Typography.Text>
      <div className="sticky-header">
        <Select
          value={selectedLevelId}
          onChange={(value) => setSelectedLevelId(value)}
          options={levels.map((level) => ({
            value: level.id,
            label: level.name,
          }))}
        />
      </div>
      <Flex vertical gap={10} ref={examsContainer}>
        {subjectsToPass
          ?.filter((subject) => !plannedExams.includes(subject.id))
          .map((subjectToPass) => (
            <Tag
              key={subjectToPass.id}
              data-event={JSON.stringify({
                title: `${subjectToPass.Subject.name}\n ‎ ${selectedLevel?.abbrev} `,
                duration: getDuration(
                  //@ts-ignore
                  subjectToPass[
                    `examDuration${trimesterOptions.find((tr) => tr.value === trimester)?.title}`
                  ],
                ),
                backgroundColor: colors[selectedLevelId],
                extendedProps: {
                  LevelSubjectId: subjectToPass.id,
                  levelId: selectedLevelId,
                },
              })}
              className="subject"
              color={colors[selectedLevelId]}
            >
              {subjectToPass.Subject.name}
            </Tag>
          ))}
      </Flex>
    </div>
  );
};
