import {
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
import { useEffect, useState } from 'react';

export const Surveillance = () => {
  const [notifications, contextHolder] = notification.useNotification({
    maxCount: 1,
  });
  const [reset, setReset] = useState(false);
  const [assignableSessions, setAssignableSessions] = useState([]);
  const [selectedProf, setSelectedProf] = useState();
  const [profs, setProfs] = useState([]);
  const [backupPercentage, setBackupPercentage] = useState<number | null>(
    window.electron.store.get('backupPercentage'),
  );
  const handleBackupPercentageChange = () => {
    if (backupPercentage) {
      setBackupPercentage(backupPercentage);
      window.electron.ipcRenderer.sendMessage('generate-backups', {
        backupPercentage: backupPercentage,
      });
    }
  };
  useEffect(() => {
    window.electron.ipcRenderer.on('generated-backups', (res: any) => {
      if (res.error) return notification.error({ message: res.error });
      notification.success({ message: 'لقد تمت صناعة حصص الاحتياط بنجاح' });
      setReset(true);
    });
    window.electron.ipcRenderer.on('fetched-possible-sessions', (res: any) => {
      setAssignableSessions(res.data);
      console.log(res);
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
    window.electron.ipcRenderer.sendMessage('fetch-profs');
  }, []);

  useEffect(() => {
    if (selectedProf)
      window.electron.ipcRenderer.sendMessage('fetch-possible-sessions', {
        profId: selectedProf,
      });
  }, [selectedProf]);
  useEffect(() => {
    if (reset) {
      if (selectedProf) {
        window.electron.ipcRenderer.sendMessage('fetch-possible-sessions', {
          profId: selectedProf,
        });
      }
      //todo probably we also reset calendar when backups change beware too much rerenders
    }
  }, [reset]);
  return (
    <div className="surveillance-wrapper">
      <Flex>
        <Flex align="center" gap={10}>
          <Typography.Text strong>نسبة الإحتياط:</Typography.Text>
          <InputNumber
            defaultValue={50}
            value={backupPercentage}
            onChange={(val) => setBackupPercentage(val)}
            min={10}
            max={80}
            precision={0}
            suffix="%"
          />
          <Button onClick={() => handleBackupPercentageChange()} type="primary">
            حفظ
          </Button>
        </Flex>
      </Flex>
      <Divider />
      {backupPercentage && (
        <>
          <Flex align="center" gap={20}>
            <Typography.Text strong>الأستاذ:</Typography.Text>
            <Select
              className="prof-select"
              onChange={(val) => setSelectedProf(val)}
              value={selectedProf}
              options={profs}
            />
          </Flex>
          <Typography.Text
            style={{ display: 'block', marginTop: '10px' }}
            strong
          >
            الحصص المتاحة:
          </Typography.Text>
          <Row gutter={10} className="sessions-wrapper">
            {Object.entries<[]>(assignableSessions).map(([date, sessions]) => (
              <Col lg={3}>
                <Typography.Text className="date" key={date}>
                  {dayjs(date).format('DD/MM')}
                </Typography.Text>
                <Flex className="sessions-group" vertical gap={10}>
                  {sessions.map((session: any) => (
                    <Tag
                      key={session.id}
                      color={session.levelSubjectId ? 'purple' : 'green'}
                      className="session"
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
                              session.LevelSubject.Group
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
                  ))}
                </Flex>
              </Col>
            ))}
          </Row>
        </>
      )}
    </div>
  );
};
