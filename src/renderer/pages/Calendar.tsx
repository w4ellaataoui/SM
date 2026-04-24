import {
  Button,
  DatePicker,
  Flex,
  Modal,
  Select,
  Space,
  Tag,
  Typography,
  message,
  notification,
} from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DeleteOutlined } from '@ant-design/icons';
import { EventApi } from '@fullcalendar/core';
import arLocale from '@fullcalendar/core/locales/ar-tn';
import interactionPlugin, {
  Draggable,
  EventDragStopArg,
} from '@fullcalendar/interaction';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { DisabledWrapper, ExamOverridesModal } from '../components';
import { CalendarSubjectPanel } from '../components/CalendarSubjectPanel';
import { Level } from '../utils/types';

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
  const [trimester, setTrimester] = useState<string | undefined>(
    'الثلاثي الأول',
  );
  const storedExamsRange: any = window.electron.store.get('exams-range');
  const [viewType, setViewType] = useState('timeGridWeek');
  const [examsRange, setExamsRange] = useState<
    [Dayjs | undefined, Dayjs | undefined]
  >(
    storedExamsRange?.[0]
      ? [dayjs(storedExamsRange[0]), dayjs(storedExamsRange[1])]
      : [undefined, undefined],
  );
  const [levels, setLevels] = useState<Level[]>([]);

  const [classroomsCount, setClassroomsCount] = useState();
  const [lastDroppedEvent, setLastDroppedEvent] = useState<EventApi>();
  // init after fetching stored calendar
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
  const [allClasses, setAllClasses] = useState<any[]>([]);
  const [overridesModalOpen, setOverridesModalOpen] = useState(false);
  const [overridesLoading, setOverridesLoading] = useState(false);
  const [overridesTargetEvent, setOverridesTargetEvent] =
    useState<EventApi | null>(null);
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
    window.electron.ipcRenderer.sendMessage('fetch-classes');

    window.electron.ipcRenderer.sendMessage('fetch-levels', {
      activeOnly: true,
    });
    window.electron.ipcRenderer.on('fetched-classes', (res: any) => {
      if (res.error) return;
      setAllClasses(res.data || []);
    });
    window.electron.ipcRenderer.on('fetched-levels', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      setLevels(res.levels);
    });
    window.electron.ipcRenderer.on('fetched-classrooms-count', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      setClassroomsCount(res);
    });
    window.electron.ipcRenderer.on('removed-calendar', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });

      setPlannedExams([]);
      notification.info({ message: 'لقد تم حذف الرزنامة	' });
    });

    window.electron.ipcRenderer.on('generated-exams', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      if (res.cancelled) return;
      const s = res.summary;
      if (s) {
        const parts: string[] = [];
        if (s.exams.created) parts.push(`${s.exams.created} جديد`);
        if (s.exams.timeUpdated)
          parts.push(`${s.exams.timeUpdated} معدّل التوقيت`);
        if (s.exams.deleted) parts.push(`${s.exams.deleted} محذوف`);
        if (s.exams.unchanged) parts.push(`${s.exams.unchanged} دون تغيير`);
        notifications.success({
          message: 'لقد تمت برمجة الأسبوع المغلق بنجاح!',
          description: parts.length ? parts.join(' • ') : undefined,
        });
      } else {
        notifications.success({
          message: 'لقد تمت برمجة الأسبوع المغلق بنجاح!',
        });
      }
    });
    window.electron.ipcRenderer.on('fetched-calendar', (res: any) => {
      if (res.error) return notifications.error({ message: res.error });
      setStoredCalendar(res.calendar);
      if (res.trimester) setTrimester(res.trimester);
      setPlannedExams(
        res.calendar.map((exam: any) => exam.extendedProps.LevelSubjectId),
      );
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('removed-calendar');
    };
  }, []);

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
          duration: 5,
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
    window.electron.ipcRenderer.on(
      'checked-overrides-availability',
      (res: any) => {
        setOverridesLoading(false);
        if (res.error) return notification.error({ message: res.error });
        if (!res.isAvailabilityEnough) {
          messageApi.error({
            content: 'القاعات المتاحة لا تسمح بهذا التعيين',
            onClick: () => messageApi.destroy(),
            duration: 5,
          });
          return;
        }
        // Commit the pending overrides to the real event
        const pending = (overridesTargetEvent as any)?._pendingUndividedIds as
          | number[]
          | undefined;
        if (overridesTargetEvent && pending) {
          overridesTargetEvent.setExtendedProp('undividedClassIds', pending);
        }
        setOverridesModalOpen(false);
        setOverridesTargetEvent(null);
      },
    );
    return () => {
      window.electron.ipcRenderer.removeAllListeners(
        'checked-overrides-availability',
      );
    };
  }, [overridesTargetEvent, messageApi]);

  const handleEventClick = (clickInfo: any) => {
    const ev: EventApi = clickInfo.event;
    if (!ev?.extendedProps?.LevelSubjectId) return;
    setOverridesTargetEvent(ev);
    setOverridesModalOpen(true);
  };

  const handleOverridesSave = (undividedClassIds: number[]) => {
    if (!overridesTargetEvent) return;
    // Stash pending ids on the event ref; commit only on success
    (overridesTargetEvent as any)._pendingUndividedIds = undividedClassIds;
    const plain: any = overridesTargetEvent.toPlainObject();
    const proposed = {
      ...plain,
      extendedProps: {
        ...plain.extendedProps,
        undividedClassIds,
      },
    };
    const calendarEvents = calendarRef.current
      ?.getApi()
      .getEvents()
      .map((e: EventApi) => e.toPlainObject());
    setOverridesLoading(true);
    window.electron.ipcRenderer.sendMessage(
      'check-overrides-availability',
      calendarEvents,
      proposed,
    );
  };

  useEffect(() => {
    if (!examsRange?.[0] && !!storedExamsRange?.[0])
      setExamsRange([
        dayjs(storedExamsRange?.[0]),
        dayjs(storedExamsRange?.[1]),
      ]);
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
    const calendarEl = document.querySelector(
      '.fc-scroller.fc-scroller-liquid-absolute',
    );
    const scrollPosition = calendarEl?.scrollTop || 0;
    // After adding the event, restore the scroll position
    setTimeout(() => {
      if (calendarEl) calendarEl.scrollTop = scrollPosition;
    }, 50); // Use a small delay to ensure the event has been added
  };

  const handleSaveCalendar = () => {
    const calendarEvents = calendarRef.current
      ?.getApi()
      .getEvents()
      .map((e: EventApi) => e.toPlainObject());
    window.electron.ipcRenderer.sendMessage('generate-exams', {
      calendar: calendarEvents,
      trimester,
      examsRange: [examsRange[0]?.toISOString(), examsRange[1]?.toISOString()],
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
              tagRender={(props: any) => (
                <Tag closable={false}>{props.label}</Tag>
              )}
              className="trimester-select"
              size="large"
              value={trimester}
              options={trimesterOptions}
              onChange={(val) => {
                setTrimester(val.at(-1));
              }}
              showSearch
              allowClear
              mode="tags"
              maxTagCount={1}
            />
            <Button
              className="submit-btn"
              type="primary"
              size="large"
              title={!trimester ? 'يجب اختيار الثلاثي' : ''}
              disabled={
                !trimester ||
                plannedExams.length === 0 ||
                !examsRange?.[0] ||
                !examsRange?.[1]
              }
              onClick={handleSaveCalendar}
            >
              حفظ الاسبوع المغلق
            </Button>
          </Space>
          <Space>
            <Typography.Text> أيام الاسبوع المغلق:</Typography.Text>
            <DatePicker.RangePicker
              placeholder={['من', 'إلى']}
              allowClear={false}
              onChange={(range) => {
                if (range && range[0] && range[1]) {
                  setExamsRange(range as [Dayjs, Dayjs]);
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
        </Flex>
        <Flex
          gap={10}
          style={{
            opacity: examsRange?.[0] ? '1' : '0',
            pointerEvents: examsRange?.[0] ? 'all' : 'none',
          }}
        >
          <CalendarSubjectPanel
            plannedExams={plannedExams}
            trimester={trimester || ''}
            levels={levels}
          />

          <div className="calendar-wrapper">
            <FullCalendar
              ref={calendarRef}
              events={storedCalendar}
              datesSet={(info) => {
                const currentViewType = info.view.type;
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
              validRange={
                examsRange?.[0]
                  ? {
                      start: examsRange?.[0]?.endOf('day')?.toISOString(),
                      end: examsRange?.[1]?.endOf('day')?.toISOString(),
                    }
                  : undefined
              }
              locales={[arLocale]}
              plugins={[interactionPlugin, timeGridPlugin]}
              droppable
              editable
              eventReceive={handleReceive}
              eventDrop={handleDrop}
              eventDragStop={handleEventRemove}
              eventClick={handleEventClick}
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
                separator: '\n↓\n',
              }}
              slotMinTime="08:00:00"
              slotMaxTime="18:30:00"
              slotDuration="00:05:00"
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
              navLinks
              allDaySlot={false}
              // eventMinWidth={100}
              eventMaxStack={viewType === 'timeGridWeek' ? 4 : 20}
            />
          </div>
        </Flex>

        {contextHolder}
        {messageContextHolder}
        <ExamOverridesModal
          open={overridesModalOpen}
          levelId={
            overridesTargetEvent?.extendedProps?.levelId ?? null
          }
          subjectName={overridesTargetEvent?.title?.split('\n')[0]?.trim()}
          levelName={
            levels.find(
              (l) =>
                l.id === overridesTargetEvent?.extendedProps?.levelId,
            )?.name
          }
          classes={allClasses}
          initialUndividedClassIds={
            (overridesTargetEvent?.extendedProps
              ?.undividedClassIds as number[]) ?? []
          }
          loading={overridesLoading}
          onSave={handleOverridesSave}
          onCancel={() => {
            setOverridesModalOpen(false);
            setOverridesTargetEvent(null);
          }}
        />
      </div>
    </DisabledWrapper>
  );
};

export default Calendar;
