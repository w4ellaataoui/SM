import {
  Alert,
  Button,
  Divider,
  Flex,
  List,
  Modal,
  Select,
  Table,
  Typography,
  Upload,
  notification,
} from 'antd';
import { DefaultOptionType } from 'antd/es/select';
import { RcFile } from 'antd/es/upload';
import { InboxOutlined } from '@ant-design/icons';
import { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';

const { Dragger } = Upload;

type FileRow = Record<string, any>;

type FieldKey = 'name' | 'lastName' | 'speciality';

const FIELD_LABELS: Record<FieldKey, string> = {
  name: 'الإسم (أو الإسم و اللقب)',
  lastName: 'اللقب (إختياري)',
  speciality: 'الإختصاص',
};

const REQUIRED_FIELDS: FieldKey[] = ['name', 'speciality'];

interface Props {
  open: boolean;
  onCancel: () => void;
  onImported?: () => void;
}

export const ImportProfsModal = ({
  open,
  onCancel,
  onImported,
}: Props) => {
  const [fileName, setFileName] = useState<string | null>(null);
  const [columns, setColumns] = useState<string[]>([]);
  const [rows, setRows] = useState<FileRow[]>([]);
  const [mapping, setMapping] = useState<Partial<Record<FieldKey, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [importErrors, setImportErrors] = useState<
    Array<{ row: number; name: string; reason: string }>
  >([]);
  console.log(importErrors);
  const resetState = () => {
    setFileName(null);
    setColumns([]);
    setRows([]);
    setMapping({});
    setSubmitting(false);
    setImportErrors([]);
  };

  const handleCancel = () => {
    resetState();
    onCancel();
  };

  const handleFile = (file: RcFile) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[firstSheetName];
        const json = XLSX.utils.sheet_to_json<FileRow>(sheet, { defval: '' });
        if (!json.length) {
          notification.error({ message: 'الملف فارغ' });
          return;
        }
        const cols = Object.keys(json[0] || {});
        setFileName(file.name);
        setColumns(cols);
        setRows(json);
        setMapping({});
      } catch (err) {
        notification.error({ message: 'تعذّر قراءة الملف' });
      }
    };
    reader.onerror = () => notification.error({ message: 'تعذّر قراءة الملف' });
    reader.readAsArrayBuffer(file);
    return false;
  };

  const columnOptions: DefaultOptionType[] = columns.map((c) => ({
    label: c,
    value: c,
  }));

  const previewColumns = useMemo(
    () =>
      columns.map((c) => ({
        title: c,
        dataIndex: c,
        key: c,
        ellipsis: true,
      })),
    [columns],
  );

  const canSubmit =
    rows.length > 0 && REQUIRED_FIELDS.every((f) => !!mapping[f]);

  const handleSubmit = () => {
    if (!canSubmit) return;
    const nameCol = mapping.name!;
    const lastNameCol = mapping.lastName;
    const specCol = mapping.speciality!;

    const payloadRows = rows
      .map((r) => {
        const first = String(r[nameCol] ?? '').trim();
        const last = lastNameCol
          ? String(r[lastNameCol] ?? '').trim()
          : '';
        const fullName = [first, last].filter(Boolean).join(' ');
        return {
          name: fullName,
          speciality: String(r[specCol] ?? '').trim(),
        };
      })
      .filter((r) => r.name);

    if (!payloadRows.length) {
      notification.error({ message: 'لا توجد صفوف صالحة للإستيراد' });
      return;
    }
    setImportErrors([]);
    setSubmitting(true);
    window.electron.ipcRenderer.sendMessage('import-profs', {
      rows: payloadRows,
    });
  };

  useEffect(() => {
    const unsubscribe = window.electron.ipcRenderer.on(
      'profs-imported',
      (res: any) => {
        setSubmitting(false);
        if (res?.error) {
          notification.error({ message: res.error });
          return;
        }
        const errs: Array<{ row: number; name: string; reason: string }> = res?.errors || [];
        const created: number = res?.created || 0;
        setImportErrors(errs);
        onImported?.();
        if (errs.length) {
          notification.warning({
            message: `تم إضافة ${created} أستاذ، ${errs.length} أخطاء`,
          });
          // Keep modal open so the user can review the errors.
          return;
        }
        notification.success({
          message: `تم إضافة ${created} أستاذ`,
        });
        resetState();
        onCancel();
      },
    );
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
      else window.electron.ipcRenderer.removeAllListeners('profs-imported');
    };
  }, [onImported, onCancel]);

  return (
    <Modal
      open={open}
      onCancel={handleCancel}
      title="إستيراد الأساتذة من ملف"
      width={900}
      destroyOnClose
      footer={[
        <Button key="cancel" onClick={handleCancel}>
          إلغاء
        </Button>,
        <Button
          key="submit"
          type="primary"
          onClick={handleSubmit}
          disabled={!canSubmit}
          loading={submitting}
        >
          إستيراد
        </Button>,
      ]}
    >
      <Flex vertical gap={16} style={{ direction: 'rtl' }}>
        <Dragger
          multiple={false}
          accept=".csv,.xlsx,.xls"
          beforeUpload={handleFile}
          showUploadList={false}
        >
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">
            اسحب الملف هنا أو اضغط لاختيار ملف
          </p>
          <p className="ant-upload-hint">ملفات CSV أو Excel (.xlsx / .xls)</p>
        </Dragger>

        {fileName && (
          <Alert
            type="info"
            showIcon
            message={`الملف: ${fileName}\n${rows.length > 0 ? `(${rows.length} صفوف)` : ''}`}
          />
        )}

        {columns.length > 0 && (
          <>
            <Divider style={{ margin: '8px 0' }}>
              ربط حقول الملف بحقول الأستاذ
            </Divider>
            <Flex gap={12} wrap="wrap">
              {(Object.keys(FIELD_LABELS) as FieldKey[]).map((f) => (
                <Flex key={f} vertical style={{ minWidth: 200, flex: 1 }}>
                  <Typography.Text strong>
                    {FIELD_LABELS[f]}
                    {REQUIRED_FIELDS.includes(f) && (
                      <Typography.Text type="danger"> *</Typography.Text>
                    )}
                  </Typography.Text>
                  <Select
                    allowClear={!REQUIRED_FIELDS.includes(f)}
                    placeholder="إختر العمود"
                    options={columnOptions}
                    value={mapping[f]}
                    onChange={(v) =>
                      setMapping((prev) => ({ ...prev, [f]: v }))
                    }
                  />
                </Flex>
              ))}
            </Flex>

            <Typography.Text type="secondary">
              ستتم مطابقة الإختصاص بالمواد الموجودة بالإسم. أي قيمة لا توجد لها
              مادة مطابقة سيتم تجاهل السطر الخاص بها.
            </Typography.Text>

            {importErrors.length > 0 && (
              <Alert
                type="warning"
                showIcon
                message={
                  <Flex justify="space-between" align="center">
                    <span>{`تعذّر إستيراد ${importErrors.length} أستاذ`}</span>
                    <Button
                      size="small"
                      onClick={() => {
                        const csvRows = [
                          'الرقم,الإسم,السبب',
                          ...importErrors.map(
                            (e) =>
                              `${e.row},"${e.name}","${e.reason}"`,
                          ),
                        ].join('\n');
                        const blob = new Blob(
                          ['\uFEFF' + csvRows],
                          { type: 'text/csv;charset=utf-8;' },
                        );
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = 'profs_errors.csv';
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                    >
                      تحميل CSV
                    </Button>
                  </Flex>
                }
                description={
                  <List
                    size="small"
                    dataSource={importErrors.slice(0, 10)}
                    renderItem={(item) => (
                      <List.Item>
                        <Typography.Text>
                          {item.name || `السطر ${item.row}`}: {item.reason}
                        </Typography.Text>
                      </List.Item>
                    )}
                    footer={
                      importErrors.length > 10 ? (
                        <Typography.Text type="secondary">
                          {`و ${importErrors.length - 10} آخرون — حمّل CSV لرؤية الكل`}
                        </Typography.Text>
                      ) : null
                    }
                  />
                }
              />
            )}

            <Divider style={{ margin: '8px 0' }}>معاينة</Divider>
            <Table
              size="small"
              columns={previewColumns}
              dataSource={rows.slice(0, 5).map((r, i) => ({ ...r, key: i }))}
              pagination={false}
              scroll={{ x: true }}
            />
          </>
        )}
      </Flex>
    </Modal>
  );
};

export default ImportProfsModal;
