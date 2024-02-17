import {
  DatePicker,
  Flex,
  Select,
  Space,
  Tag,
  Typography,
  notification,
} from 'antd';
import { useEffect, useRef, useState } from 'react';
import { Level, Subject } from '../utils/types';
import FullCalendar from '@fullcalendar/react';
// import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin, { Draggable } from '@fullcalendar/interaction';
import timeGridPlugin from '@fullcalendar/timegrid';
import arLocale from '@fullcalendar/core/locales/ar-tn';
import dayjs, { Dayjs } from 'dayjs';
import { colors } from '../utils/constants';
import { EventApi } from '@fullcalendar/core';

type SubjectToPass = {
  id: number; //levelSubjectId (to create exams)
  Subject: Subject;
  examDuration1: number;
  examDuration2: number;
  examDuration3: number;
};
const Calendar = () => {
  const calendarRef = useRef<any>(null);
  const examsContainer = useRef<any>();
  const [subjectsToPass, setSubjectsToPass] = useState<SubjectToPass[]>();
  const [trimester, setTrimester] = useState(1);
  const [examsRange, setExamsRange] = useState<[Dayjs, Dayjs]>([
    dayjs().startOf('week'),
    dayjs().endOf('week'),
  ]);
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [levels, setLevels] = useState<Level[]>([]);
  //init after fetching stored calendar
  const [plannedExams, setPlannedExams] = useState<number[]>([]);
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
  console.log(subjectsToPass);
  useEffect(() => {
    if (selectedLevel !== undefined)
      window.electron.ipcRenderer.sendMessage('fetch-subjects-by-level', {
        levelId: selectedLevel,
      });
  }, [selectedLevel]);
  useEffect(() => {
    new Draggable(examsContainer.current, {
      itemSelector: '.subject',
    });
  }, []);

  const handleDrop = (args: any) => {
    console.log(args.event.toPlainObject().extendedProps.LevelSubjectId);
    setPlannedExams([
      ...plannedExams,
      args.event.toPlainObject().extendedProps.LevelSubjectId,
    ]);
  };

  const getDuration = (duration: number) => {
    const hours = Math.floor(duration);
    const mins = 60 * (duration - hours);
    return dayjs
      .duration({
        hours,
        minutes: mins,
      })
      .format('HH:mm');
  };

  return (
    <div className="calendar-page">
      <Flex className="settings-section" vertical gap={20}>
        <Space>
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
          <button
            onClick={() =>
              console.log(
                calendarRef.current
                  ?.getApi()
                  .getEvents()
                  .map((e: EventApi) => e.toPlainObject()),
              )
            }
          >
            ok
          </button>
        </Space>
        <Space>
          <Typography.Text> أيام الاسبوع المغلق:</Typography.Text>
          <DatePicker.RangePicker
            onChange={(range) => {
              if (range && range[0] && range[1])
                setExamsRange(range as [Dayjs, Dayjs]);
            }}
            value={examsRange}
          />
        </Space>
      </Flex>
      <Flex gap={20}>
        <div className="subjects-panel">
          <Select
            value={selectedLevel}
            onChange={(value) => setSelectedLevel(value)}
            options={levels.map((level) => ({
              value: level.id,
              label: level.name,
            }))}
          />
          <Flex vertical gap={10} ref={examsContainer}>
            {subjectsToPass
              ?.filter((subject) => !plannedExams.includes(subject.id))
              .map((subjectToPass) => (
                <Tag
                  key={subjectToPass.id}
                  data-event={JSON.stringify({
                    title: `‎ ${levels.find((lvl) => lvl.id === selectedLevel)
                      ?.abbrev} /${subjectToPass.Subject.name}`,
                    duration: getDuration(
                      //@ts-ignore
                      subjectToPass[`examDuration${trimester}`],
                    ),
                    backgroundColor: colors[selectedLevel],
                    extendedProps: { LevelSubjectId: subjectToPass.id },
                  })}
                  className="subject"
                  color={colors[selectedLevel]}
                >
                  {subjectToPass.Subject.name}
                </Tag>
              ))}
          </Flex>
        </div>
        <div className="calendar-wrapper">
          <FullCalendar
            ref={calendarRef}
            direction="rtl"
            titleFormat={{ month: '2-digit', day: '2-digit' }}
            headerToolbar={{
              left: 'prev,next',
              center: 'title',
              right: 'timeGridWeek,timeGridDay',
            }}
            locale="ar-tn"
            validRange={{
              start: examsRange[0].toISOString(),
              end: examsRange[1].endOf('day').toISOString(),
            }}
            locales={[arLocale]}
            plugins={[interactionPlugin, timeGridPlugin]}
            droppable={true}
            editable={true}
            eventReceive={handleDrop}
            slotLabelFormat={{
              hour: 'numeric',
              minute: '2-digit',
              hour12: false,
            }}
            eventTimeFormat={{
              hour: 'numeric',
              minute: '2-digit',
              hour12: false,
            }}
            slotMinTime={'08:00:00'}
            slotMaxTime={'18:30:00'}
            initialView="timeGridWeek"
            views={{
              timeGridWeek: {
                type: 'timeGridWeek',
                buttonText: 'عرض الأسبوع', // Customize the text for the timeGridWeek button
              },
              timeGridDay: {
                type: 'timeGridDay',
                buttonText: 'عرض اليوم', // Customize the text for the timeGridWeek button
              },
            }}
            navLinks={true}
            allDaySlot={false}
          />
        </div>
      </Flex>
      {contextHolder}
    </div>
  );
};

export default Calendar;
