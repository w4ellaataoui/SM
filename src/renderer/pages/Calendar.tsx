import {
  Button,
  DatePicker,
  Flex,
  Modal,
  Select,
  Space,
  Tag,
  Typography,
  notification,
  message,
} from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Level, Subject } from '../utils/types';
import FullCalendar from '@fullcalendar/react';
import interactionPlugin, {
  Draggable,
  EventDragStopArg,
} from '@fullcalendar/interaction';
import timeGridPlugin from '@fullcalendar/timegrid';
import arLocale from '@fullcalendar/core/locales/ar-tn';
import dayjs, { Dayjs } from 'dayjs';
import { colors } from '../utils/constants';
import { EventApi } from '@fullcalendar/core';
import { DeleteOutlined } from '@ant-design/icons';
import { DisabledWrapper } from '../components';
import { useNavigate } from 'react-router-dom';

type SubjectToPass = {
  id: number; //levelSubjectId (to create exams)
  Subject: Subject;
  examDuration1: number;
  examDuration2: number;
  examDuration3: number;
};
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
export const Calendar = () => {
  const navigate = useNavigate();
  const calendarRef = useRef<any>(null);
  const examsContainer = useRef<any>();
  const [subjectsToPass, setSubjectsToPass] = useState<SubjectToPass[]>();
  const [trimester, setTrimester] = useState('الثلاثي الأول');
  const storedExamsRange: any = window.electron.store.get('exams-range');
  const [viewType, setViewType] = useState('timeGridWeek');
  const [examsRange, setExamsRange] = useState<
    [Dayjs | undefined, Dayjs | undefined]
  >(
    storedExamsRange[0]
      ? [dayjs(storedExamsRange[0]), dayjs(storedExamsRange[1])]
      : [undefined, undefined],
  );
  const [selectedLevelId, setSelectedLevelId] = useState(1);
  const [levels, setLevels] = useState<Level[]>([]);
  const selectedLevel = levels.find((lvl) => lvl.id === selectedLevelId);

  const [classroomsCount, setClassroomsCount] = useState();
  const [lastDroppedEvent, setLastDroppedEvent] = useState<EventApi>();
  //init after fetching stored calendar
  const [storedCalendar, setStoredCalendar] = useState<any>();
  const [notifications, contextHolder] = notification.useNotification({
    maxCount: 1,
    rtl: true,
    placement: 'topLeft',
  });
  const [messageApi, messageContextHolder] = message.useMessage({
    maxCount: 1,
  });
  const [plannedExams, setPlannedExams] = useState<number[]>([]);
  const handleEventRemove = ({ el, event, jsEvent }: EventDragStopArg) => {
    const calendarContainer = calendarRef.current.elRef.current;
    const calendarView = calendarContainer.querySelector(
      '.fc-view-harness-active',
    );
    if (!calendarView) return;
    const divRect = calendarView.getBoundingClientRect();
    const mouseX = jsEvent.clientX;
    const mouseY = jsEvent.clientY;
    if (
      mouseX < divRect.left ||
      mouseX > divRect.right ||
      mouseY < divRect.top ||
      mouseY > divRect.bottom
    ) {
      event.remove();
      setPlannedExams(
        plannedExams.filter(
          (exam) => exam !== event.toPlainObject().extendedProps.LevelSubjectId,
        ),
      );
    }
  };
  const eventAllow = (dropInfo: any) => {
    return dayjs.utc(dropInfo.start).get('hours') >= 8;
  };
  useEffect(() => {
    window.electron.ipcRenderer.sendMessage('fetch-calendar');
    window.electron.ipcRenderer.sendMessage('fetch-classrooms-count');

    window.electron.ipcRenderer.sendMessage('fetch-levels', {
      activeOnly: true,
    });
    window.electron.ipcRenderer.on('fetched-levels', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      setLevels(res.levels);
      if (res.levels.length) setSelectedLevelId(res.levels[0].id);
    });
    window.electron.ipcRenderer.on('fetched-classrooms-count', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      setClassroomsCount(res);
    });
    window.electron.ipcRenderer.on('removed-calendar', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      else {
        setPlannedExams([]);
        notification.info({ message: 'لقد تم حذف الرزنامة	' });
      }
    });

    window.electron.ipcRenderer.on('fetched-subjects-by-level', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      setSubjectsToPass(res.data);
    });
    window.electron.ipcRenderer.on('generated-exams', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      window.electron.store.set('exams-range', [
        examsRange[0]?.toISOString(),
        examsRange[1]?.toISOString(),
      ]);
      notifications.success({ message: 'لقد تمت برمجة الأسبوع المغلق بنجاح!' });
    });
    window.electron.ipcRenderer.on('fetched-calendar', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      setStoredCalendar(res.calendar);
      if (res.trimester) setTrimester(res.trimester);
      setPlannedExams(
        res.calendar.map((exam: any) => exam.extendedProps.LevelSubjectId),
      );
    });
  }, []);
  useEffect(() => {
    //to make sure items are draggable
    new Draggable(examsContainer.current, {
      itemSelector: '.subject',
    });
  }, [levels]);
  useEffect(() => {
    window.electron.ipcRenderer.on('fetched-availability', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      const eventToUpdate: EventApi = calendarRef.current
        ?.getApi()
        .getEvents()
        .find(
          (e: EventApi) =>
            e.extendedProps.LevelSubjectId === res.levelSubjectId,
        );
      if (!res.isAvailabilityEnough) {
        if (res.isUpdate && lastDroppedEvent) {
          eventToUpdate.setStart(lastDroppedEvent.start!);
          eventToUpdate.setEnd(lastDroppedEvent.end!);
        } else {
          eventToUpdate.remove();
          setPlannedExams((prev: any) =>
            prev.filter((examId: number) => examId !== res.levelSubjectId),
          );
        }
        messageApi.error({
          content: 'القاعات المتاحة لا تسمح بهذا التعيين',
          onClick: () => messageApi.destroy(),
          duration: 1000,
        });
      } else {
        setLastDroppedEvent(eventToUpdate);
      }
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('fetched-availability');
    };
  }, [lastDroppedEvent]);
  useEffect(() => {
    if (selectedLevelId !== undefined)
      window.electron.ipcRenderer.sendMessage('fetch-subjects-by-level', {
        levelId: selectedLevelId,
      });
  }, [selectedLevelId]);
  useEffect(() => {
    if (!examsRange[0])
      setExamsRange([dayjs(storedExamsRange[0]), dayjs(storedExamsRange[1])]);
  }, [storedExamsRange]);
  const handleDrop = (eventDropInfo: any) => {
    const calendarEvents = calendarRef.current
      ?.getApi()
      .getEvents()
      .map((e: EventApi) => e.toPlainObject());
    setLastDroppedEvent(eventDropInfo.oldEvent);
    window.electron.ipcRenderer.sendMessage(
      'fetch-availability',
      calendarEvents,
      eventDropInfo.event.toPlainObject(),
      true,
    );
  };
  const handleReceive = (args: any) => {
    const calendarEvents = calendarRef.current
      ?.getApi()
      .getEvents()
      .map((e: EventApi) => e.toPlainObject());
    setLastDroppedEvent(args.event);

    window.electron.ipcRenderer.sendMessage(
      'fetch-availability',
      calendarEvents,
      args.event.toPlainObject(),
    );
    setPlannedExams([
      ...plannedExams,
      args.event.toPlainObject().extendedProps.LevelSubjectId,
    ]);
  };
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
  const handleSaveCalendar = () => {
    const calendarEvents = calendarRef.current
      ?.getApi()
      .getEvents()
      .map((e: EventApi) => e.toPlainObject());
    window.electron.ipcRenderer.sendMessage('generate-exams', {
      calendar: calendarEvents,
      trimester,
    });
  };
  const handleResetCalendar = () => {
    const calendarApi = calendarRef.current?.getApi();
    calendarApi?.removeAllEvents();
    window.electron.ipcRenderer.sendMessage('reset-calendar');
  };
  return (
    <DisabledWrapper
      disabled={!levels.length || !classroomsCount}
      action={() =>
        !levels.length ? navigate('/levels') : navigate('/classrooms')
      }
    >
      <div className="calendar-page">
        <Flex className="settings-section" vertical gap={20}>
          <Space>
            <Typography.Text> رزنامة:</Typography.Text>
            <Select
              value={trimester}
              //todo add enum to map trimester to an integer to use in getDuration
              options={trimesterOptions}
              onChange={(val) => setTrimester(val)}
            />
            <Button
              className="submit-btn"
              type="primary"
              size="large"
              disabled={
                plannedExams.length === 0 || !examsRange[0] || !examsRange[1]
              }
              onClick={handleSaveCalendar}
            >
              برمجة الاسبوع المغلق
            </Button>
          </Space>
          <Space>
            <Typography.Text> أيام الاسبوع المغلق:</Typography.Text>
            <DatePicker.RangePicker
              allowClear={false}
              onChange={(range) => {
                if (range && range[0] && range[1]) {
                  setExamsRange(range as [Dayjs, Dayjs]);
                  window.electron.store.set('exams-range', [
                    range[0]?.toISOString(),
                    range[1]?.toISOString(),
                  ]);
                }
              }}
              value={examsRange}
            />
            <Button
              className="reset-btn"
              danger
              icon={<DeleteOutlined />}
              onClick={() =>
                Modal.confirm({
                  title: ' هل أنت متأكد؟ ',
                  content: (
                    <Typography.Text
                      direction="rtl"
                      strong
                      style={{ display: 'block', marginInlineStart: 'auto' }}
                    >
                      سيتم حذف الإختبارات و حصص المراقبة !
                    </Typography.Text>
                  ),
                  type: 'warn',
                  onOk: handleResetCalendar,
                  okButtonProps: { danger: true, icon: <DeleteOutlined /> },
                  okText: 'حذف',
                  cancelText: 'رجوع',
                  maskClosable: true,
                })
              }
            >
              حذف الرزنامة
            </Button>
          </Space>

          <Typography.Text
            className="total-groups"
            style={{ display: examsRange[0] ? 'block' : 'none' }}
          >
            <Typography.Text strong>
              {selectedLevel?.totalGroups}
            </Typography.Text>
            {`:  مجموع أقسام / أفواج  ${selectedLevel?.name}`}
          </Typography.Text>
        </Flex>
        {/* //todo make this invisible using css when no dates is defined same for total groups */}
        <Flex gap={10} style={{ display: examsRange[0] ? 'flex' : 'none' }}>
          <div className="subjects-panel">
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
          <div className="calendar-wrapper">
            <FullCalendar
              ref={calendarRef}
              events={storedCalendar}
              datesSet={(info) => {
                var currentViewType = info.view.type;
                setViewType(currentViewType);
              }}
              timeZone="UTC"
              direction="rtl"
              titleFormat={{ month: '2-digit', day: '2-digit' }}
              headerToolbar={{
                left: 'prev,next',
                center: 'title',
                right: 'timeGridWeek,timeGridDay',
              }}
              locale="ar-tn"
              validRange={{
                start: examsRange[0]?.endOf('day')?.toISOString(),
                end: examsRange[1]?.endOf('day')?.toISOString(),
              }}
              locales={[arLocale]}
              plugins={[interactionPlugin, timeGridPlugin]}
              droppable={true}
              editable={true}
              eventReceive={handleReceive}
              eventDrop={handleDrop}
              eventDragStop={handleEventRemove}
              eventAllow={eventAllow}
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
              slotDuration={'00:05:00'}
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
              // eventMinWidth={100}
              eventMaxStack={viewType === 'timeGridWeek' ? 4 : 20}
            />
          </div>
        </Flex>

        {contextHolder}
        {messageContextHolder}
      </div>
    </DisabledWrapper>
  );
};

export default Calendar;
