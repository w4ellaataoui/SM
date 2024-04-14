import FullCalendar from '@fullcalendar/react';
import {
  Alert,
  Button,
  Col,
  Divider,
  Flex,
  InputNumber,
  Row,
  Select,
  Tag,
  Typography,
  notification,
} from 'antd';
import dayjs from 'dayjs';
import { useEffect, useRef, useState } from 'react';
import arLocale from '@fullcalendar/core/locales/ar-tn';
import timeGridPlugin from '@fullcalendar/timegrid';
import { calculateSumOfDurations } from '../utils/helpers';
import { DeleteOutlined } from '@ant-design/icons';

export const Surveillance = () => {
  const [notifications, contextHolder] = notification.useNotification({
    maxCount: 1,
  });
  const calendarRef = useRef<any>(null);
  const [profsAssignedSessions, setProfsAssignedSessions] = useState<any[]>([]);
  const examsRange = window.electron.store.get('exams-range');
  const calendar = window.electron.store.get('calendar');
  const [reset, setReset] = useState(false);
  const [totalHours, setTotalHours] = useState(0);
  const [statistics, setStatistics] = useState<{
    totalUnassignedExams?: number;
    totalUnassignedBackups?: number;
  }>({});
  const [assignableSessions, setAssignableSessions] = useState([]);
  const [selectedProf, setSelectedProf] = useState();
  const [profs, setProfs] = useState([]);
  const [storedBackupPercentage, setStoredBackupPercentage] = useState<
    number | null
  >(window.electron.store.get('backupPercentage'));
  const [backupPercentage, setBackupPercentage] = useState<number | null>(
    storedBackupPercentage || 50,
  );
  const handleAssignSession = (session: any) => {
    window.electron.ipcRenderer.sendMessage('assign-session', {
      profId: selectedProf,
      sessionId: session.id,
      isBackup: session.isBackup,
    });
  };
  const handleBackupPercentageChange = () => {
    if (backupPercentage) {
      setBackupPercentage(backupPercentage);
      window.electron.ipcRenderer.sendMessage('generate-backups', {
        backupPercentage: backupPercentage,
      });
    }
  };

  const handleRemoveSession = (e: any) => {
    window.electron.ipcRenderer.sendMessage('unassign-session', {
      sessionId: e.event._def.extendedProps.sessionId,
      isBackup: e.event._def.extendedProps.isBackup,
      startDate: e.event._def.extendedProps.startDate,
      endDate: e.event._def.extendedProps.endDate,
    });
  };

  const handleUnassignAll = () => {
    window.electron.ipcRenderer.sendMessage('unassign-prof-sessions', {
      profId: selectedProf,
    });
  };
  useEffect(() => {
    window.electron.ipcRenderer.on('fetched-possible-sessions', (res: any) => {
      setAssignableSessions(res.possibleSessions);
      setProfsAssignedSessions(
        res.profsAssignedSessions.map((session: any) => ({
          backgroundColor: session.isBackup ? '#f6ffed' : '#f9f0ff',
          textColor: session.isBackup ? '#389e0d' : '#531dab',
          //textColor
          title: `${
            session.levelSubjectId
              ? `${session.LevelSubject.Subject.name}\n(${
                  session.Group ? session.Group.name : session.Class.name
                })`
              : 'إحتياط'
          } `,
          start: dayjs(session.startDate).toISOString(),
          end: dayjs(session.endDate).toISOString(),
          sessionId: session.id,
          isBackup: !!session.isBackup,
          //added to use the same filter func as controller:
          startDate: dayjs(session.startDate).toISOString(),
          endDate: dayjs(session.endDate).toISOString(),
        })),
      );
      setTotalHours(
        calculateSumOfDurations(
          res.profsAssignedSessions.map((session: any) => ({
            startDate: session.startDate,
            endDate: session.endDate,
          })),
        ),
      );
      setStatistics({
        totalUnassignedExams: res.totalUnassignedExams,
        totalUnassignedBackups: res.totalUnassignedBackups,
      });
    });
    window.electron.ipcRenderer.on('fetched-profs', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      const profData = JSON.parse(res);
      setProfs(
        profData.map((prof: any) => ({
          label: prof.name,
          value: prof.id,
        })),
      );
      if (!!profData.length) setSelectedProf(profData[0].id);
    });
    window.electron.ipcRenderer.on('unassigned-prof-sessions', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      else {
        setReset(true);
      }
    });
    window.electron.ipcRenderer.sendMessage('fetch-profs');
  }, []);
  useEffect(() => {
    window.electron.ipcRenderer.on('generated-backups', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      setStoredBackupPercentage(backupPercentage);
      notification.success({ message: 'لقد تمت صناعة حصص الاحتياط بنجاح' });
      setReset(true);
    });

    return () => {
      window.electron.ipcRenderer.removeAllListeners('generated-backups');
    };
  }, [backupPercentage]);

  useEffect(() => {
    if (selectedProf)
      window.electron.ipcRenderer.sendMessage('fetch-possible-sessions', {
        profId: selectedProf,
      });
  }, [selectedProf]);
  useEffect(() => {
    window.electron.ipcRenderer.on('assigned-session', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      window.electron.ipcRenderer.sendMessage('fetch-possible-sessions', {
        profId: selectedProf,
      });
    });
    window.electron.ipcRenderer.on('unassigned-session', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      window.electron.ipcRenderer.sendMessage('fetch-possible-sessions', {
        profId: selectedProf,
      });
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('assigned-session');
      window.electron.ipcRenderer.removeAllListeners('unassigned-session');
    };
  }, [selectedProf]);

  useEffect(() => {
    if (reset) {
      if (selectedProf) {
        window.electron.ipcRenderer.sendMessage('fetch-possible-sessions', {
          profId: selectedProf,
        });
        setReset(false);
      }
    }
  }, [reset]);
  return !!calendar?.length ? (
    <div className="surveillance-wrapper">
      <Flex justify="space-between">
        <Flex align="center" gap={10}>
          <Typography.Text strong>نسبة الإحتياط:</Typography.Text>
          <InputNumber
            size="small"
            value={backupPercentage}
            onChange={(val) => setBackupPercentage(val)}
            min={10}
            max={80}
            precision={0}
            suffix="%"
          />
          <Button
            size="small"
            disabled={
              !!storedBackupPercentage &&
              storedBackupPercentage === backupPercentage
            }
            onClick={() => handleBackupPercentageChange()}
            type="primary"
          >
            حفظ
          </Button>
        </Flex>
        {storedBackupPercentage && (
          <Flex vertical gap={3}>
            <Flex gap={5}>
              <Typography.Text strong>
                حصص المراقبة الغير مبرمجة :
              </Typography.Text>
              <Typography.Text type="danger">
                {statistics.totalUnassignedExams}
              </Typography.Text>
            </Flex>
            <Flex gap={5}>
              <Typography.Text strong>
                حصص الإحتياط الغير مبرمجة :
              </Typography.Text>
              <Typography.Text type="danger">
                {statistics.totalUnassignedBackups}
              </Typography.Text>
            </Flex>
          </Flex>
        )}
      </Flex>
      <Divider />
      {storedBackupPercentage && (
        <>
          <Flex align="center" gap={20}>
            <Typography.Text strong>الأستاذ:</Typography.Text>
            <Select
              className="prof-select"
              onChange={(val) => setSelectedProf(val)}
              value={selectedProf}
              options={profs}
            />
            <Typography.Text strong> عدد الساعات:</Typography.Text>
            <Typography.Text type="secondary">{totalHours}</Typography.Text>
            <Button
              className="reset-btn"
              onClick={handleUnassignAll}
              icon={<DeleteOutlined />}
              danger
            >
              إعادة ضبط الكل
            </Button>
          </Flex>
          <Typography.Text
            style={{ display: 'block', marginTop: '10px' }}
            strong
          >
            الحصص المتاحة:
          </Typography.Text>
          <Row gutter={10} wrap={false} className="sessions-wrapper">
            {Object.entries<[]>(assignableSessions).map(([date, sessions]) => (
              <Col lg={3}>
                <Typography.Text className="date" key={date}>
                  {dayjs(date).format('DD/MM')}
                </Typography.Text>
                <Flex className="sessions-group" vertical gap={10}>
                  {/*//? calling this to update the sessions list without having re-fetch data  */}
                  {
                    // getAssignableSessions(sessions, profsAssignedSessions)
                    sessions.map((session: any) => (
                      <Tag
                        key={session.id}
                        color={session.levelSubjectId ? 'purple' : 'green'}
                        className="session"
                        onClick={() => handleAssignSession(session)}
                      >
                        <Typography.Text className="name">
                          {`${
                            session.levelSubjectId
                              ? `${session.LevelSubject.Subject.name}`
                              : 'إحتياط'
                          }`}
                          {session.levelSubjectId && (
                            <div className="class">
                              {` (${
                                session.Group
                                  ? session.Group.name
                                  : session.Class.name
                              })`}
                            </div>
                          )}
                        </Typography.Text>
                        <Flex>
                          {`${dayjs(session.startDate).format('HH:mm')}`}
                          {` إلى ${dayjs(session.endDate).format('HH:mm')}`}
                        </Flex>
                      </Tag>
                    ))
                  }
                </Flex>
              </Col>
            ))}
          </Row>
          {/* calendar */}
          <FullCalendar
            ref={calendarRef}
            height={400}
            eventClick={handleRemoveSession}
            events={profsAssignedSessions}
            timeZone="UTC"
            direction="rtl"
            titleFormat={{ month: '2-digit', day: '2-digit' }}
            headerToolbar={{
              left: 'prev,next',
              center: 'title',
              right: '',
            }}
            locale="ar-tn"
            validRange={{
              start: dayjs(examsRange[0]).endOf('day').toISOString(),
              end: dayjs(examsRange[1]).endOf('day').toISOString(),
            }}
            locales={[arLocale]}
            plugins={[timeGridPlugin]}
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
            slotDuration={'00:10:00'}
            initialView="timeGridWeek"
            allDaySlot={false}
          />
        </>
      )}
    </div>
  ) : (
    <Alert
      showIcon
      type="warning"
      message="الرجاء برمجة رزنامة الاسبوع المغلق أولاً"
    />
  );
};
