import { Empty, Flex, Modal, Switch, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';

interface ClassLite {
  id: number;
  name: string;
  divided?: boolean;
  LevelId?: number;
  Level?: { id: number };
}

interface Props {
  open: boolean;
  levelId: number | null;
  levelName?: string;
  subjectName?: string;
  classes: ClassLite[];
  initialUndividedClassIds: number[];
  loading?: boolean;
  onSave: (undividedClassIds: number[]) => void;
  onCancel: () => void;
}

export const ExamOverridesModal = ({
  open,
  levelId,
  levelName,
  subjectName,
  classes,
  initialUndividedClassIds,
  loading,
  onSave,
  onCancel,
}: Props) => {
  const dividedClasses = useMemo(
    () =>
      classes.filter(
        (c) =>
          !!c.divided &&
          (c.LevelId === levelId || c.Level?.id === levelId),
      ),
    [classes, levelId],
  );

  const [undividedIds, setUndividedIds] = useState<number[]>(
    initialUndividedClassIds,
  );

  useEffect(() => {
    if (open) setUndividedIds(initialUndividedClassIds);
  }, [open, initialUndividedClassIds]);

  const title = subjectName
    ? `تخصيص التقسيم: ${subjectName}${levelName ? ` - ${levelName}` : ''}`
    : 'تخصيص التقسيم لهذا الإمتحان';

  return (
    <Modal
      open={open}
      title={title}
      onOk={() => onSave(undividedIds)}
      onCancel={onCancel}
      okText="حفظ"
      cancelText="إلغاء"
      confirmLoading={loading}
      destroyOnClose
    >
      {dividedClasses.length === 0 ? (
        <Empty description="لا يوجد قسم مقسّم إلى أفواج في هذا المستوى" />
      ) : (
        <Flex vertical gap={12} style={{ direction: 'rtl' }}>
          <Typography.Text type="secondary">
            قم بإيقاف التقسيم لهذا الإمتحان لكل قسم على حدة. إذا كان التقسيم
            مفعّلا فستتم برمجة الإمتحان بحسب الأفواج، وإذا تم إيقافه فسيُبرمج
            كقسم كامل لهذا الإمتحان فقط.
          </Typography.Text>
          {dividedClasses.map((c) => {
            const isDividedForExam = !undividedIds.includes(c.id);
            return (
              <Flex
                key={c.id}
                justify="space-between"
                align="center"
                style={{
                  padding: '8px 12px',
                  background: '#fafafa',
                  borderRadius: 6,
                }}
              >
                <Typography.Text strong>{c.name}</Typography.Text>
                <Switch
                  checked={isDividedForExam}
                  checkedChildren="مقسّم"
                  unCheckedChildren="غير مقسّم"
                  onChange={(checked) => {
                    setUndividedIds((prev) =>
                      checked
                        ? prev.filter((id) => id !== c.id)
                        : prev.includes(c.id)
                          ? prev
                          : [...prev, c.id],
                    );
                  }}
                />
              </Flex>
            );
          })}
        </Flex>
      )}
    </Modal>
  );
};

export default ExamOverridesModal;
