import { App, Button, Checkbox, Form, InputNumber, Modal, Space } from 'antd';
import { useEffect, useState } from 'react';
import styles from '../styles/Level.module.scss';
import { ArrowLeftOutlined, DeleteOutlined } from '@ant-design/icons';
import { CheckboxValueType } from 'antd/es/checkbox/Group';
import { arraysHaveSameValues } from '../utils/helpers';
import { Level } from '../utils/types';
export const Levels = () => {
  const [form] = Form.useForm();
  const [levels, setLevels] = useState<Level[]>([]);
  const { notification } = App.useApp();
  const [selectedIds, setSelectedIds] = useState<any>([]);
  const [levelClassses, setLevelClassses] = useState<any>({});
  const [didLevelsChange, setDidLevelsChange] = useState(false);
  const [didLevelClassesChange, setDidLevelClassesChange] = useState(false);
  useEffect(() => {
    window.electron.ipcRenderer.sendMessage('fetch-levels');
    window.electron.ipcRenderer.on('fetched-levels', (res: any) => {
      if (res.error) return notification.error({ message: 'لقد حدث خطأ' });
      setLevels(res.levels);
      console.log('levels', res);
      console.log('env', process.env.NODE_ENV);
    });
    window.electron.ipcRenderer.on('levels-defined', (data: any) => {
      if (data.error)
        notification.error({ message: data.message ?? 'لقد حدث خطأ' });
      else {
        notification.success({ message: 'تم تحديد المستويات و الأقسام' });
        window.electron.ipcRenderer.sendMessage('fetch-levels');

        setDidLevelClassesChange(false);
        setDidLevelsChange(false);
      }
    });
  }, []);
  useEffect(() => {
    form.setFieldValue(
      'levels',
      levels.filter((lvl: any) => lvl.active).map((lvl: any) => lvl.id),
    );
    let initialLevelClasses: any = {};
    setSelectedIds(
      levels.filter((lvl: any) => lvl.active).map((lvl: any) => lvl.id),
    );
    levels.forEach((lvl: any) => {
      if (lvl.active) initialLevelClasses[lvl.id] = lvl.nbrClass;
    });
    setLevelClassses(initialLevelClasses);
  }, [levels]);

  const handleLevelsChange = (newVals: Array<CheckboxValueType>) => {
    setSelectedIds(newVals);
    setDidLevelsChange(
      !arraysHaveSameValues(
        newVals,
        levels.filter((lvl: any) => lvl.active).map((lvl: any) => lvl.id),
      ),
    );
  };
  const handleLevelsSubmit = (_data: any) => {
    const areLevelsDefined = levels.some((level) => level.active);
    const defineLevels = () => {
      const levelsPayload = selectedIds.map((id: any) => ({
        ...levels.find((lvl: any) => lvl.id === id),
        nbrClass: levelClassses[id] ?? 1,
      }));
      window.electron.ipcRenderer.sendMessage('define-levels', levelsPayload);
    };
    if (areLevelsDefined)
      return Modal.confirm({
        title: 'أنت بصدد تغير المستويات مما سيؤدي لحذف المعطيات المتعلقة بها',
        icon: <DeleteOutlined style={{ color: 'red' }} />,
        onOk: () => defineLevels(),
        okText: 'واصل',
        okButtonProps: {
          danger: true,
        },
        cancelText: 'رجوع',
      });
    defineLevels();
  };

  return (
    <div className={styles.levelsWrapper}>
      <h1>المستويات</h1>
      <br />
      <Form form={form} onFinish={handleLevelsSubmit}>
        <Form.Item name={'levels'}>
          <Checkbox.Group
            onChange={handleLevelsChange}
            rootClassName={styles.checkboxWrapper}
          >
            {levels.map((level: Level) => {
              const selectedElem = selectedIds.includes(level.id);
              selectedIds.find((lvl: any) => lvl.id === level.id);
              return (
                <Space key={level.id}>
                  <Checkbox value={level.id}>{level.name} </Checkbox>
                  {selectedElem && (
                    <>
                      <ArrowLeftOutlined />
                      <InputNumber
                        parser={(value) => value && Math.floor(parseInt(value))}
                        suffix={levelClassses[level.id] > 1 ? 'أقسام' : 'قسم'}
                        onChange={(value) => {
                          setLevelClassses((prev: any) => ({
                            ...prev,
                            [level.id]: value,
                          }));
                          const areEqual = Object.keys(levelClassses).every(
                            (key) => {
                              if (!selectedIds.includes(Number(key)))
                                return true;

                              const lvl = levels.find(
                                (lvl: Level) => lvl.id.toString() == key,
                              );
                              return lvl?.id === level.id
                                ? lvl?.nbrClass === value
                                : lvl?.nbrClass == levelClassses[key];
                            },
                          );
                          setDidLevelClassesChange(!areEqual);
                        }}
                        defaultValue={levelClassses[level.id] || 1}
                        min={1}
                      />
                    </>
                  )}
                </Space>
              );
            })}
          </Checkbox.Group>
        </Form.Item>

        <Button
          disabled={!didLevelsChange && !didLevelClassesChange}
          htmlType="submit"
        >
          حفظ
        </Button>
      </Form>
    </div>
  );
};

export default Levels;
