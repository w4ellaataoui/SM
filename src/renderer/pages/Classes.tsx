import {
  App,
  Button,
  Checkbox,
  Flex,
  InputNumber,
  Modal,
  Space,
  Table,
  Typography,
  notification,
} from 'antd';
import { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';
import { Class, Level } from '../utils/types';
import { debounce, reversedSort } from '../utils/helpers';
import Icon from '@ant-design/icons/lib/components/Icon';
import dayjs from 'dayjs';
import Title from 'antd/es/typography/Title';
export const Classes = () => {
  const [classes, setClasses] = useState<Class[]>([]);
  const [classDetails, setClassDetails] = useState<any>(null);
  const [openClassDetailsModal, setOpenClassDetailsModal] = useState(false);
  const { notification } = App.useApp();

  const columns: ColumnsType<Class & { changed?: boolean }> = [
    {
      key: 'name',
      title: 'الإسم',
      dataIndex: 'name',
      align: 'right',
    },
    {
      key: 'level',
      title: 'المستوى',
      align: 'right',
      dataIndex: 'Level',
      render: (level: Level) => level.name,
    },
    {
      key: 'size',
      title: 'عدد التلاميذ',
      dataIndex: 'size',
      align: 'right',
      render: (size, record) => (
        <InputNumber
          onChange={(value) => handleSizeChange(value, record)}
          defaultValue={size}
          placeholder="العدد"
        />
      ),
    },
    {
      key: 'divided',
      title: 'نظام أفواج',
      dataIndex: 'divided',
      align: 'right',
      render: (divided, record) =>
        record.size && (
          <Space id={`toggle-wrapper-${record.id}`}>
            <Checkbox
              onChange={(e) => handleDividedChange(e.target.checked, record)}
              defaultChecked={divided}
            />
            {!!record.groups.length && (
              <>
                <Flex gap={10} align="center">
                  <Typography.Text>فوج 1 :</Typography.Text>
                  <InputNumber
                    value={record.groups[0].size}
                    min={1}
                    max={record.size! - 1}
                    onChange={(value) => {
                      if (!value) return;
                      setClasses(
                        classes.map((c) =>
                          c.id === record.id
                            ? {
                                ...c,
                                groups: [
                                  {
                                    ...record.groups[0],
                                    size: value || 0,
                                  },
                                  {
                                    ...record.groups[1],
                                    size: record.size! - value,
                                  },
                                ],
                                changed: true,
                              }
                            : c,
                        ),
                      );
                    }}
                  />
                </Flex>
                <Flex gap={10} align="center">
                  <Typography.Text>فوج 2 :</Typography.Text>
                  <InputNumber
                    value={record.groups[1]?.size}
                    max={record.size! - 1}
                    onChange={(value) => {
                      if (!value) return;
                      setClasses(
                        classes.map((c) =>
                          c.id === record.id
                            ? {
                                ...c,
                                groups: [
                                  {
                                    ...record.groups[0],
                                    size: record.size! - value,
                                  },
                                  {
                                    ...record.groups[1],
                                    size: value || 0,
                                  },
                                ],
                                changed: true,
                              }
                            : c,
                        ),
                      );
                    }}
                  />
                </Flex>
                <Button
                  disabled={!record.changed}
                  type="primary"
                  onClick={() => handleChangeGroupSizes(record)}
                >
                  حفظ
                </Button>
              </>
            )}
          </Space>
        ),
    },
    {
      key: 'profs',
      title: 'الأساتذة',
      align: 'center',
      render: (_, record) => (
        <Button
          onClick={() => viewProfessors(record.id)}
          type="text"
          icon={
            <Icon
              component={() => (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 64 64"
                  id="presentation"
                  width="25px"
                  height="25px"
                >
                  <g data-name="Layer 1">
                    <path
                      fill="#4ecc71"
                      d="M60.98,5.01v42a1.99943,1.99943,0,0,1-2,2h-28a2.00591,2.00591,0,0,1-2-2v-42a2.00587,2.00587,0,0,1,2-2h28A1.99939,1.99939,0,0,1,60.98,5.01Z"
                    ></path>
                    <path
                      fill="#fff"
                      d="M57.98,3.01v42a1.99943,1.99943,0,0,1-2,2h-27v-42a2.00587,2.00587,0,0,1,2-2Z"
                      opacity=".2"
                    ></path>
                    <path
                      fill="#fedb8e"
                      d="M24.5,12.5A9.49868,9.49868,0,0,1,7.58,18.43s0,.01-.01,0A9.50747,9.50747,0,0,1,15,3a9.33759,9.33759,0,0,1,3.27.58A9.48979,9.48979,0,0,1,24.5,12.5Z"
                    ></path>
                    <path
                      fill="#fedb8e"
                      d="M40.25,24.55,27,30.01H23v29a2.00591,2.00591,0,0,1-2,2H19a2.00591,2.00591,0,0,1-2-2V43.12a2.20634,2.20634,0,0,0-.985-1.825,2.02133,2.02133,0,0,0-2.03,0A2.18189,2.18189,0,0,0,13,43.12V59.01a2.00591,2.00591,0,0,1-2,2H9a2.00591,2.00591,0,0,1-2-2v-16H5a2.00591,2.00591,0,0,1-2-2v-15a2.00587,2.00587,0,0,1,2-2h7.28l3.22,4.97,3.22-4.97H27L37.67,19.9l.73-.28a2.633,2.633,0,1,1,1.85,4.93Z"
                    ></path>
                    <path
                      fill="#fff"
                      d="M20.34 9.51A9.53839 9.53839 0 0 1 7.58 18.43C1.64882 11.00463 9.2454.31182 18.27 3.58A9.45042 9.45042 0 0 1 20.34 9.51zM37.67 19.9a2.74826 2.74826 0 0 1-1.58 1.66L22.84 27.02h-4v29a2.006 2.006 0 0 1-2 2l-2 0a2.01067 2.01067 0 0 1-2-2V40.13a2.00143 2.00143 0 1 0-3.99995.00008L8.84 56.02A1.996 1.996 0 0 1 7 58.01v-15H5a2.00591 2.00591 0 0 1-2-2v-15a2.00587 2.00587 0 0 1 2-2h7.28l3.22 4.97 3.22-4.97H27z"
                      opacity=".2"
                    ></path>
                    <path
                      fill="#383f40"
                      d="M59,1.95551H31a3.00328,3.00328,0,0,0-3,3V22.5069l-1.1665.44861H18.74121a1.00125,1.00125,0,0,0-.83935.45606L15.519,27.08735l-2.38232-3.67578a1.00127,1.00127,0,0,0-.83936-.45606H5.019a3.00329,3.00329,0,0,0-3,3v15a3.00328,3.00328,0,0,0,3,3H6c.026.94679.01769,13.6542.01905,15a3.00327,3.00327,0,0,0,3,3h2a3.00328,3.00328,0,0,0,3-3V43.062a1.20769,1.20769,0,0,1,.57959-1.01856,4.98491,4.98491,0,0,1-.53662-.83789l.55811.84278A1.02048,1.02048,0,0,1,16.019,43.062V58.95551a3.00328,3.00328,0,0,0,3,3h2a3.00328,3.00328,0,0,0,3-3v-28h3A3.28135,3.28135,0,0,0,28,30.63319V46.95551a3.00328,3.00328,0,0,0,3,3H59a3.00328,3.00328,0,0,0,3-3v-42A3.00328,3.00328,0,0,0,59,1.95551Zm-32.17871,27H23.019a.99974.99974,0,0,0-1,1v29a1.001,1.001,0,0,1-1,1h-2a1.001,1.001,0,0,1-1-1V43.062a3.00091,3.00091,0,1,0-6,0V58.95551a1.001,1.001,0,0,1-1,1h-2a1.001,1.001,0,0,1-1-1c.02473-6.89939-.03192-21.19353-.019-28a1,1,0,1,0-2,0v11H5.019a1.001,1.001,0,0,1-1-1v-15a1.001,1.001,0,0,1,1-1h6.73487l2.92578,4.51465a1.00042,1.00042,0,0,0,1.67871,0l2.92627-4.51465H27.019c1.59034-.41821,10.02722-3.84515,11.76374-4.45208A1.62486,1.62486,0,0,1,40.90625,22.52a1.80732,1.80732,0,0,1-1.021,1.05566ZM60,46.95551a1.001,1.001,0,0,1-1,1H31a1.001,1.001,0,0,1-1-1V29.80958l10.64648-4.38434a3.81067,3.81067,0,0,0,2.14307-2.2334,3.6409,3.6409,0,0,0-4.72516-4.5556L30,21.73768V4.95551a1.001,1.001,0,0,1,1-1H59a1.001,1.001,0,0,1,1,1Z"
                    ></path>
                    <path
                      fill="#383f40"
                      d="M15.019,22.94575a10.5118,10.5118,0,0,0,10.5-10.5c-.5766-13.92969-20.42547-13.92566-21,.00006A10.51178,10.51178,0,0,0,15.019,22.94575Zm0-19a8.50981,8.50981,0,0,1,8.5,8.5c-.42749,11.26086-16.57422,11.25775-17-.00012A8.50979,8.50979,0,0,1,15.019,3.94575Z"
                    ></path>
                  </g>
                </svg>
              )}
            ></Icon>
          }
        />
      ),
    },
  ];
  const profsColumns: ColumnsType<any> = [
    {
      key: 'subjet',
      title: 'المادة',
      align: 'right',
      render: (_, record) => record.Subject?.name,
    },
    {
      key: 'name',
      title: 'الإسم و الّقب',
      align: 'right',
      render: (_, record) => record.Prof?.name,
    },
    {
      key: 'specialty',
      title: 'الإختصاص',
      align: 'right',
      render: (_, record) => record.Prof?.speciality?.name,
    },
    {
      key: 'recruitmentDate',
      title: 'تاريخ الإنتداب',
      dataIndex: 'recruitmentDate',
      align: 'right',
      render: (_, record) =>
        dayjs(record.Prof?.recruitmentDate).format('YY/MM/DD'),
    },
  ];
  const handleSizeChange = debounce((value: number, record: Class) => {
    window.electron.ipcRenderer.sendMessage('update-class-size', {
      id: record.id,
      size: value,
    });
  }, 1000);
  const handleChangeGroupSizes = (record: Class) => {
    window.electron.ipcRenderer.sendMessage('change-groups-sizes', {
      classId: record.id,
      groups: record.groups,
    });
  };
  const viewProfessors = (classId: number) => {
    window.electron.ipcRenderer.sendMessage('fetch-class-profs', {
      classId,
    });
  };
  const handleDividedChange = (divided: boolean, record: Class) => {
    window.electron.ipcRenderer.sendMessage('toggle-class-groups', {
      classId: record.id,
      divided,
    });
  };
  useEffect(() => {
    window.electron.ipcRenderer.on('fetched-classes', (res: any) => {
      setClasses(res.data);
    });
    window.electron.ipcRenderer.on('updated-class-size', (res: any) => {
      if (res.error) notification.error({ message: res.error });
      else {
        setClasses((prev) =>
          prev.map((c) =>
            c.id === res.class.id
              ? {
                  ...c,
                  size: res.class.size,
                  groups: res.updatedGroup
                    ? c.groups.map((group) =>
                        group.id === res.updatedGroup.id
                          ? { ...group, size: res.updatedGroup.size }
                          : {
                              ...group,
                              size: res.class.size - res.updatedGroup.size,
                            },
                      )
                    : c.groups,
                }
              : c,
          ),
        );
        notification.success({ message: 'تم تغيير حجم القسم', duration: 2 });
      }
    });
    window.electron.ipcRenderer.on('fetched-class-profs', (res: any) => {
      if (res.error) notification.error({ message: res.error });
      else {
        setClassDetails(res.data);
        setOpenClassDetailsModal(true);
      }
    });
    window.electron.ipcRenderer.on('toggled-class-groups', (res: any) => {
      if (res.error) notification.error({ message: res.error });
      else if (res.aborted) {
        //reset checkbox;
        const checkBox = document
          .getElementById(`toggle-wrapper-${res.classId}`)
          ?.querySelector('.ant-checkbox');
        const input = checkBox?.querySelector(
          '.ant-checkbox-input',
        ) as HTMLInputElement;

        if (!res.divided) {
          checkBox?.classList.add('ant-checkbox-checked');
          input.checked = true;
        } else {
          checkBox?.classList.remove('ant-checkbox-checked');
          input.checked = false;
        }
      } else {
        window.electron.ipcRenderer.sendMessage('fetch-classes');
      }
    });
    window.electron.ipcRenderer.on('changed-groups-sizes', (res: any) => {
      if (res.error) notification.error({ message: res.error });
      else {
        setClasses((prev) =>
          prev.map((c) =>
            c.id === res.classId ? { ...c, changed: false } : c,
          ),
        );
      }
    });
    window.electron.ipcRenderer.sendMessage('fetch-classes');
  }, []);
  return (
    <div className={'classesWrapper'}>
      <h1>اللأقسام</h1>
      <br />
      <Table
        columns={columns}
        dataSource={classes}
        locale={{
          emptyText: 'الرجاء تحديد المستويات أوّلا',
        }}
        // pagination={{
        //   pageSize: 20,
        //   showTotal: (total) => `${total} قسم`,
        // }}
        pagination={false}
        footer={() => (
          <Typography.Text strong>{`${classes.length} قسم`}</Typography.Text>
        )}
        rowKey="id"
      />
      {openClassDetailsModal && (
        <Modal
          className="class-details-modal"
          open={openClassDetailsModal}
          onCancel={() => setOpenClassDetailsModal(false)}
          closable={true}
          title={
            <Title className="title" level={2}>
              أساتذة القسم
            </Title>
          }
          footer={false}
          width={'80%'}
        >
          <Title level={5} className="name">
            <span className="label">{`${classDetails.name}  `}</span>
            :اللإسم
          </Title>

          <Title level={5}>
            عدد التلاميد:
            <span className="label">{` ${classDetails.size || ' '}`}</span>
          </Title>

          <Table
            columns={profsColumns}
            dataSource={classDetails?.teachedBy}
            pagination={false}
          />
        </Modal>
      )}
    </div>
  );
};

export default Classes;
