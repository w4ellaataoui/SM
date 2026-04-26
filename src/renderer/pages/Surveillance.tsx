import {
  Alert,
  Button,
  Checkbox,
  Col,
  Divider,
  Flex,
  Form,
  InputNumber,
  Modal,
  Row,
  Select,
  Tag,
  TimePicker,
  Tooltip,
  Typography,
  notification,
} from 'antd';
import locale from 'antd/es/locale/ar_EG';
import dayjs from 'dayjs';
import { useEffect, useRef, useState } from 'react';
import { DeleteOutlined, PlusCircleOutlined } from '@ant-design/icons';
import arLocale from '@fullcalendar/core/locales/ar-tn';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import { calculateSumOfDurations, uuid } from '../utils/helpers';

export const Surveillance = () => {
  const [notifications, contextHolder] = notification.useNotification({
    maxCount: 1,
    placement: 'topLeft',
  });
  const calendarRef = useRef<any>(null);
  const [profsAssignedSessions, setProfsAssignedSessions] = useState<any[]>([]);
  const examsRange = window.electron.store.get('exams-range');
  const calendar = window.electron.store.get('calendar');
  const [reset, setReset] = useState(false);
  const [statistics, setStatistics] = useState<{
    totalUnassignedExams?: number;
    totalUnassignedBackups?: number;
  }>();
  const [averages, setAverages] = useState<{
    averageWork?: number;
    averageBackups?: number;
  }>();
  const [totalHours, setTotalHours] = useState<{
    work: number;
    backup: number;
  }>();
  const [assignableSessions, setAssignableSessions] = useState([]);
  const [selectedProf, setSelectedProf] = useState<number | null>(null);
  const [selectedSpeciality, setSelectedSpeciality] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  const [profs, setProfs] = useState<
    { label: string; value: number; option: any }[]
  >([]);
  const [specialities, setSpecialities] = useState<any[]>([]);
  const subjects = Object.values(assignableSessions)
    .flat()
    .reduce((acc: any[], session: any) => {
      const existingSubject = acc.find(
        (s) => s.value === (session?.levelSubjectId || 0),
      );
      if (!existingSubject && session.levelSubjectId) {
        acc.push({
          label: `${session.LevelSubject?.Subject?.name} - ${session.LevelSubject?.Level?.name}`,
          value: session.levelSubjectId,
        });
      }
      return acc;
    }, []);
  const [openAddBackupModal, setOpenAddBackupModal] = useState(false);
  const [addBackupForm] = Form.useForm();
  const formStartDate = Form.useWatch('start', addBackupForm);
  const [openAutoDistributeModal, setOpenAutoDistributeModal] = useState(false);
  const [autoDistributeForm] = Form.useForm();
  const [isDistributing, setIsDistributing] = useState(false);
  const [storedBackupPercentage, setStoredBackupPercentage] = useState<
    number | null
  >(window.electron.store.get('backupPercentage'));
  const [backupPercentage, setBackupPercentage] = useState<number | null>(
    storedBackupPercentage || 15,
  );
  const handleAssignSession = (session: any) => {
    try {
      window.electron.ipcRenderer.sendMessage('assign-session', {
        profId: selectedProf,
        sessionId: session.id,
        isBackup: session.isBackup,
      });
    } catch (error) {
      notification.error({ message: 'error' });
    }
  };
  const handleBackupPercentageChange = () => {
    if (backupPercentage) {
      setBackupPercentage(backupPercentage);
      window.electron.ipcRenderer.sendMessage('generate-backups', {
        backupPercentage,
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
  const handleResetSurveillance = () => {
    window.electron.ipcRenderer.sendMessage('unassign-all-sessions');
  };
  const handleAddBackupSession = (data: any) => {
    const payload = {
      // fix 1 hour decalage
      startDate: dayjs
        .utc(data.day)
        .set('hour', data.start.hour())
        .set('m', data.start.minute())
        .toISOString(),
      endDate: dayjs
        .utc(data.day)
        .set('hour', data.end.hour())
        .set('m', data.end.minute())
        .toISOString(),
    };
    window.electron.ipcRenderer.sendMessage('create-backup-session', {
      backup: payload,
    });
  };
  const handleAutoDistribute = (data: any) => {
    setIsDistributing(true);
    window.electron.ipcRenderer.sendMessage('auto-distribute-sessions', {
      minSessionsPerProf: data.minSessionsPerProf,
      maxSessionsPerProf: data.maxSessionsPerProf,
      maxSessionsPerDay: data.maxSessionsPerDay,
      preferredDaysSpread: data.preferredDaysSpread,
      preventSpecialityConflict: data.preventSpecialityConflict,
    });
  };
  const disabledStartHours = () => {
    const disabledHoursArray = [];
    // Loop through hours from 0 to 23
    for (let hour = 0; hour < 24; hour++) {
      // Disable hours before 7:00 and after 19:00
      if (hour < 7 || hour > 19) {
        disabledHoursArray.push(hour);
      }
    }
    return disabledHoursArray;
  };

  const disabledHours = () => {
    const currentHour = formStartDate?.hour();
    const disabledHours = [];
    for (let i = 0; i < currentHour; i++) {
      disabledHours.push(i);
    }
    return disabledHours;
  };

  const disabledMinutes = (selectedHour: any) => {
    if (selectedHour === formStartDate.hour()) {
      const currentMinute = formStartDate.minute();
      const disabledMinutes = [];
      for (let i = 0; i < currentMinute; i++) {
        disabledMinutes.push(i);
      }
      return disabledMinutes;
    } else return [];
  };
  useEffect(() => {
    window.electron.ipcRenderer.on('fetched-possible-sessions', (res: any) => {
      setAssignableSessions(res.possibleSessions);
      setProfsAssignedSessions(
        res.profsAssignedSessions.map((session: any) => {
          const duration = dayjs(session.endDate).diff(
            dayjs(session.startDate),
            'minutes',
          );
          return {
            backgroundColor: session.isBackup ? '#f6ffed' : '#f9f0ff',
            textColor: session.isBackup ? '#389e0d' : '#531dab',
            // textColor
            title: `${
              !session.isBackup
                ? `${session.LevelSubject.Subject.name}\n(${
                    session.Group ? session.Group.name : session.Class.name
                  })`
                : 'إحتياط'
            } `,
            className: duration < 90 ? 'compact' : '',
            start: dayjs(session.startDate).toISOString(),
            end: dayjs(session.endDate).toISOString(),
            sessionId: session.id,
            isBackup: !!session.isBackup,
            // added to use the same filter func as controller:
            startDate: dayjs(session.startDate).toISOString(),
            endDate: dayjs(session.endDate).toISOString(),
          };
        }),
      );
      setTotalHours({
        work: calculateSumOfDurations(
          res.profsAssignedSessions
            .filter((session: any) => !session.isBackup)
            .map((session: any) => ({
              startDate: session.startDate,
              endDate: session.endDate,
            })),
        ),
        backup: calculateSumOfDurations(
          res.profsAssignedSessions
            .filter((session: any) => session.isBackup)
            .map((session: any) => ({
              startDate: session.startDate,
              endDate: session.endDate,
            })),
        ),
      });
      setStatistics({
        ...statistics,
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
          option: prof,
        })),
      );
      const uniqueSpecialities = Array.from(
        new Map(
          profData.map((prof: any) => [
            prof.speciality.id,
            { label: prof.speciality.name, value: prof.speciality.id },
          ]),
        ).values(),
      );
      setSpecialities([
        {
          label: 'الكل',
          value: null,
        },
        ...uniqueSpecialities,
      ]);
      if (!!profData.length) setSelectedProf(profData[0].id);
    });
    window.electron.ipcRenderer.on('unassigned-prof-sessions', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      else {
        setReset(true);
      }
    });
    window.electron.ipcRenderer.on('unassigned-all-sessions', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      else {
        setReset(true);
      }
    });
    window.electron.ipcRenderer.on('fetched-averages', (res: any) => {
      if (res.error) return notification.error({ message: res.error });

      setAverages({
        averageWork: res.averageWork,
        averageBackups: res.averageBackups,
      });
    });
    window.electron.ipcRenderer.sendMessage('fetch-profs');
    window.electron.ipcRenderer.sendMessage('fetch-averages');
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
    window.electron.ipcRenderer.on('created-backup-session', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      window.electron.ipcRenderer.sendMessage('fetch-possible-sessions', {
        profId: selectedProf,
      });
      setOpenAddBackupModal(false);
    });
    window.electron.ipcRenderer.on('assigned-session', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      try {
        window.electron.ipcRenderer.sendMessage('fetch-possible-sessions', {
          profId: selectedProf,
        });
      } catch (error) {
        notification.error({ message: 'error' });
      }
    });
    window.electron.ipcRenderer.on('unassigned-session', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      window.electron.ipcRenderer.sendMessage('fetch-possible-sessions', {
        profId: selectedProf,
      });
    });
    window.electron.ipcRenderer.on('auto-distributed-sessions', (res: any) => {
      setIsDistributing(false);
      if (res.error) {
        notification.error({ message: res.error });
      } else {
        notification.success({
          message: `تم توزيع ${res.assignedCount} حصة بنجاح`,
        });
        setOpenAutoDistributeModal(false);
        autoDistributeForm.resetFields();
        setReset(true);
      }
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('assigned-session');
      window.electron.ipcRenderer.removeAllListeners('unassigned-session');
      window.electron.ipcRenderer.removeAllListeners('created-backup-session');
      window.electron.ipcRenderer.removeAllListeners(
        'auto-distributed-sessions',
      );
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
  return !!calendar?.length && !!profs.length ? (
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
          <Flex align="center" gap={10}>
            <Tooltip title="محو البرمجة" placement="bottom">
              <Button
                onClick={() =>
                  Modal.confirm({
                    title: ' هل أنت متأكد؟ ',
                    type: 'confirm',
                    okText: 'حذف',
                    onOk: handleResetSurveillance,
                    okButtonProps: {
                      danger: true,
                    },
                    cancelText: 'رجوع',
                  })
                }
                danger
                type="text"
                icon={<DeleteOutlined />}
              />
            </Tooltip>
            <Flex vertical gap={3}>
              <Flex gap={5}>
                <Typography.Text strong>
                  حصص المراقبة الغير مبرمجة :
                </Typography.Text>
                <Typography.Text type="danger">
                  {statistics?.totalUnassignedExams}
                </Typography.Text>
              </Flex>
              <Flex gap={5}>
                <Typography.Text strong>
                  حصص الإحتياط الغير مبرمجة :
                </Typography.Text>
                <Typography.Text type="danger">
                  {statistics?.totalUnassignedBackups}
                </Typography.Text>
              </Flex>
            </Flex>
          </Flex>
        )}
      </Flex>
      <Divider />
      {storedBackupPercentage && (
        <>
          <Flex align="center" gap={20} wrap="wrap">
            <Typography.Text strong>الأستاذ:</Typography.Text>
            <Select
              className="prof-select"
              onChange={(val: any) => {
                setSelectedProf(val);
                setSelectedSubject(null);
              }}
              value={selectedProf}
              options={
                selectedSpeciality
                  ? profs.filter(
                      (prof: any) =>
                        prof.option.specialityId === selectedSpeciality,
                    )
                  : profs
              }
              showSearch
              filterOption={(inputValue, option: any) =>
                option?.label
                  ?.toString()
                  ?.toUpperCase()
                  .indexOf(inputValue.toUpperCase()) !== -1
              }
            />
            <Typography.Text strong>الإختصاص:</Typography.Text>
            <Select
              className="prof-select"
              placeholder="إختصاص الاستاذ"
              onChange={(val: any) => {
                setSelectedSpeciality(val);
                setSelectedProf(
                  val
                    ? (profs.find(
                        (prof: any) => prof.option.speciality?.id === val,
                      )?.value ?? null)
                    : (profs[0]?.value ?? null),
                );
              }}
              value={selectedSpeciality}
              defaultValue={null}
              allowClear
              options={specialities}
              showSearch
              filterOption={(inputValue, option: any) =>
                option?.label
                  ?.toString()
                  ?.toUpperCase()
                  .indexOf(inputValue.toUpperCase()) !== -1
              }
            />
            <Typography.Text strong> ساعات العمل الفعلي:</Typography.Text>
            <Typography.Text type="secondary">
              {totalHours?.work}
            </Typography.Text>
            <Typography.Text strong> ساعات الاحتياط:</Typography.Text>
            <Typography.Text type="secondary">
              {totalHours?.backup}
            </Typography.Text>
            <Typography.Text strong>
              معدل عدد ساعات العمل الفعلي:
            </Typography.Text>
            <Typography.Text type="secondary">
              {averages?.averageWork}
            </Typography.Text>
            <Typography.Text strong>معدل عدد ساعات الاحتياط:</Typography.Text>
            <Typography.Text type="secondary">
              {averages?.averageBackups}
            </Typography.Text>
            <Button
              className="reset-btn"
              onClick={() =>
                Modal.confirm({
                  title: ' هل أنت متأكد؟ ',
                  type: 'confirm',
                  okText: 'حذف',
                  onOk: handleUnassignAll,
                  okButtonProps: {
                    danger: true,
                  },
                  cancelText: 'رجوع',
                })
              }
              icon={<DeleteOutlined />}
              danger
            >
              محو حصص الاستاذ
            </Button>
          </Flex>
          <Flex
            align="center"
            justify="space-between"
            style={{ marginTop: '20px' }}
          >
            <Flex align="center" gap={10}>
              <Typography.Text strong>الحصص المتاحة:</Typography.Text>
              <Select
                className="subject-select"
                placeholder="المادة"
                onChange={(val: any) => setSelectedSubject(val)}
                value={
                  Object.values(assignableSessions).length
                    ? selectedSubject
                    : undefined
                }
                defaultValue={null}
                allowClear
                options={
                  Object.values(assignableSessions).length
                    ? [
                        { label: 'الكل', value: null },
                        { label: 'إحتياط', value: 0 },
                        ...subjects,
                      ]
                    : []
                }
                showSearch
                filterOption={(inputValue, option: any) =>
                  option?.label
                    ?.toString()
                    ?.toUpperCase()
                    .indexOf(inputValue.toUpperCase()) !== -1
                }
              />
            </Flex>
            <Flex gap={10}>
              <Button
                onClick={() => setOpenAutoDistributeModal(true)}
                className="addBtn"
                type="primary"
              >
                توزيع آلي للحصص
              </Button>
              <Button
                onClick={() => setOpenAddBackupModal(true)}
                className="addBtn"
                type="default"
                icon={<PlusCircleOutlined />}
              >
                إضافة حصة إحتياط
              </Button>
            </Flex>
          </Flex>
          <Row gutter={10} wrap={false} className="sessions-wrapper">
            {Object.entries<[]>(assignableSessions).map(([date, sessions]) => (
              <Col lg={3} key={uuid()} className="day-wrapper">
                <Typography.Text className="date">{date}</Typography.Text>
                <Flex className="sessions-group" vertical gap={10}>
                  {sessions
                    .filter((session: any) =>
                      !!selectedSubject || selectedSubject === 0
                        ? selectedSubject === 0
                          ? !session.levelSubjectId
                          : session.levelSubjectId === selectedSubject
                        : true,
                    )
                    .map((session: any) => (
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
                          {`${dayjs.utc(session.startDate).format('HH:mm')}`}
                          {` إلى ${dayjs.utc(session.endDate).format('HH:mm')}`}
                        </Flex>
                      </Tag>
                    ))}
                </Flex>
              </Col>
            ))}
          </Row>
          {/* calendar */}
          <FullCalendar
            ref={calendarRef}
            height={450}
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
            slotMinTime="08:00:00"
            slotMaxTime="18:30:00"
            slotDuration="00:30:00"
            initialView="timeGridWeek"
            allDaySlot={false}
          />
          {openAddBackupModal && (
            <Modal
              open={openAddBackupModal}
              title="إضافة حصة إحتياط"
              okText="إضافة"
              cancelText="غلق"
              onOk={() => addBackupForm.submit()}
              onCancel={() => setOpenAddBackupModal(false)}
            >
              <Form
                form={addBackupForm}
                layout="vertical"
                colon
                onFinish={handleAddBackupSession}
              >
                <Form.Item
                  label="اليوم"
                  name="day"
                  required
                  rules={[
                    {
                      required: true,
                      message: 'الرجاء إدخال اليوم',
                    },
                  ]}
                >
                  <Select
                    options={Array.from(
                      new Set(
                        calendar.map((exam: any) =>
                          dayjs(exam.start).format('YYYY-MM-DD'),
                        ),
                      ),
                    ).map((day: any) => ({
                      label: dayjs(day).format('MM-DD'),
                      value: day,
                    }))}
                  />
                </Form.Item>
                <Form.Item
                  label="ساعة البداية"
                  name="start"
                  required
                  rules={[
                    {
                      required: true,
                      message: 'الرجاء إدخال ساعة البداية',
                    },
                  ]}
                >
                  <TimePicker
                    hideDisabledOptions
                    allowClear={false}
                    format="HH:mm"
                    showNow={false}
                    disabledTime={() => ({
                      disabledHours: disabledStartHours,
                    })}
                    showSecond={false}
                    placeholder="البداية"
                    locale={locale.DatePicker}
                    onChange={() => addBackupForm.setFieldValue('end', '')}
                  />
                </Form.Item>
                <Form.Item
                  label="ساعة النهاية"
                  name="end"
                  required
                  rules={[
                    {
                      required: true,
                      message: 'الرجاء إدخال ساعة النهاية',
                    },
                  ]}
                >
                  <TimePicker
                    hideDisabledOptions
                    format="HH:mm"
                    showNow={false}
                    showSecond={false}
                    placeholder="النهاية"
                    locale={locale.DatePicker}
                    disabled={!formStartDate}
                    disabledTime={() => ({
                      disabledHours,
                      disabledMinutes,
                    })}
                  />
                </Form.Item>
              </Form>
            </Modal>
          )}
          {openAutoDistributeModal && (
            <Modal
              open={openAutoDistributeModal}
              title="توزيع آلي للحصص"
              okText="توزيع"
              cancelText="إغلاق"
              onOk={() => autoDistributeForm.submit()}
              onCancel={() => setOpenAutoDistributeModal(false)}
              confirmLoading={isDistributing}
            >
              <Form
                form={autoDistributeForm}
                layout="vertical"
                colon
                onFinish={handleAutoDistribute}
              >
                <Form.Item
                  label="الحد الأدنى للحصص لكل أستاذ"
                  name="minSessionsPerProf"
                  initialValue={4}
                  rules={[
                    {
                      required: true,
                      message: 'الرجاء إدخال الحد الأدنى',
                    },
                  ]}
                >
                  <InputNumber min={1} max={20} />
                </Form.Item>
                <Form.Item
                  label="الحد الأقصى للحصص لكل أستاذ"
                  name="maxSessionsPerProf"
                  initialValue={6}
                  rules={[
                    {
                      required: true,
                      message: 'الرجاء إدخال الحد الأقصى',
                    },
                  ]}
                >
                  <InputNumber min={1} max={20} />
                </Form.Item>
                <Form.Item
                  label="الحد الأقصى للحصص في اليوم الواحد لكل أستاذ"
                  name="maxSessionsPerDay"
                  initialValue={2}
                  rules={[
                    {
                      required: true,
                      message: 'الرجاء إدخال الحد الأقصى في اليوم',
                    },
                  ]}
                >
                  <InputNumber min={1} max={10} />
                </Form.Item>
                <Form.Item
                  label="عدد الأيام المفضل لنشر الحصص"
                  name="preferredDaysSpread"
                  initialValue={3}
                  rules={[
                    {
                      required: true,
                      message: 'الرجاء إدخال عدد الأيام',
                    },
                  ]}
                >
                  <InputNumber min={1} max={7} />
                </Form.Item>
                <Form.Item
                  label="منع توزيع المواد لأساتذة متخصصين فيها"
                  name="preventSpecialityConflict"
                  valuePropName="checked"
                  initialValue={true}
                >
                  <Checkbox />
                </Form.Item>
              </Form>
            </Modal>
          )}
        </>
      )}
    </div>
  ) : (
    <Alert
      showIcon
      type="warning"
      message="الرجاء برمجة رزنامة الاسبوع المغلق و إضافة اساتذة أولاً"
    />
  );
};
