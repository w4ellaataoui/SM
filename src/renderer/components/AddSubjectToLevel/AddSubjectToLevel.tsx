import { Form, InputNumber, Modal, notification, Select, Switch } from 'antd';
import { FC, useEffect, useState } from 'react';
import { Level, Subject } from '../../utils/types';
type AddSubjectToLevelProps = {
  open: boolean;
  onClose: Function;
  subject: Subject;
};
export const AddSubjectToLevel: FC<AddSubjectToLevelProps> = ({
  open,
  onClose,
  subject,
}) => {
  const [form] = Form.useForm();
  const [levels, setLevels] = useState([]);
  const handleAddLevel = (data: any) => {
    window.electron.ipcRenderer.sendMessage('add-subject-to-level', data);
  };
  const alreadyStudiedBy = subject.studiedBy?.map(
    (level) => level.LevelSubject.levelId,
  );
  useEffect(() => {
    window.electron.ipcRenderer.sendMessage('fetch-levels');
    window.electron.ipcRenderer.on('fetched-levels', (res: any) => {
      if (res.error) return notification.error({ message: 'لقد حدث خطأ' });
      setLevels(res.levels);
    });
    window.electron.ipcRenderer.on('added-subject-to-level', (res: any) => {
      if (res.error) return notification.error({ message: 'لقد حدث خطأ' });
      notification.success({ message: 'تمت الاضافة بنجاح!' });
      window.electron.ipcRenderer.sendMessage('fetch-subjects');

      onClose();
    });
  }, []);
  return (
    <Modal
      title="إضافة مادة إلى المستوى"
      open={open}
      onClose={() => onClose()}
      destroyOnClose
      okText="إضافة"
      cancelText="رجوع"
      onOk={() => form.submit()}
      onCancel={() => onClose()}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleAddLevel}
        initialValues={{
          passable: false,
          examDuration1: 1,
          examDuration2: 1,
          examDuration3: 1,
        }}
      >
        <Form.Item hidden name="subjectId" initialValue={subject.id} />
        <Form.Item
          name="levelId"
          label="المستوى"
          required
          rules={[{ required: true, message: 'الرجاء إختيار المستوى' }]}
        >
          <Select
            placeholder="المستوى"
            options={levels
              .filter((level: Level) => !alreadyStudiedBy?.includes(level.id))
              .map((level: Level) => ({
                label: level.name,
                value: level.id,
              }))}
          />
        </Form.Item>
        <Form.Item name="passable" label="تختبر في الأسبوع المغلق	">
          <Switch />
        </Form.Item>
        <Form.Item name="examDuration1" label="مدة الاختبار (الثلاثي الأول)">
          <InputNumber
            style={{ minWidth: '150px' }}
            //@ts-ignore
            min={0.5}
            step={0.5}
            max={6}
            suffix="ساعة"
            //@ts-ignore
            parser={(value) => {
              if (!value) return '';
              if (
                [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6].includes(
                  parseFloat(value),
                )
              ) {
                return value;
              }
              return (Math.round(parseFloat(value) * 2) / 2).toString();
            }}
            placeholder="مدة الاختبار (الثلاثي الأول)"
          />
        </Form.Item>
        <Form.Item name="examDuration2" label="مدة الاختبار (الثلاثي الثاني)">
          <InputNumber
            style={{ minWidth: '150px' }}
            //@ts-ignore
            min={0.5}
            step={0.5}
            max={6}
            suffix="ساعة"
            //@ts-ignore
            parser={(value) => {
              if (!value) return '';
              if (
                [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6].includes(
                  parseFloat(value),
                )
              ) {
                return value;
              }
              return (Math.round(parseFloat(value) * 2) / 2).toString();
            }}
            placeholder="مدة الاختبار (الثلاثي الثاني)"
          />
        </Form.Item>
        <Form.Item name="examDuration3" label="مدة الاختبار (الثلاثي الثالث)">
          <InputNumber
            style={{ minWidth: '150px' }}
            //@ts-ignore
            min={0.5}
            step={0.5}
            max={6}
            suffix="ساعة"
            //@ts-ignore
            parser={(value) => {
              if (!value) return '';
              if (
                [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6].includes(
                  parseFloat(value),
                )
              ) {
                return value;
              }
              return (Math.round(parseFloat(value) * 2) / 2).toString();
            }}
            placeholder="مدة الاختبار (الثلاثي الثالث)"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};
