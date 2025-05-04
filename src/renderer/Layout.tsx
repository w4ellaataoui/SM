import {
  Layout as AntLayout,
  App,
  ConfigProvider,
  Menu,
  MenuProps,
  Modal,
  Typography,
  notification,
} from 'antd';
import { ThemeConfig } from 'antd/es/config-provider/context';
import locale from 'antd/es/locale/fr_FR';
import dayjs from 'dayjs';
import duration from 'dayjs/plugin/duration';
import timezone from 'dayjs/plugin/timezone';
import updateLocale from 'dayjs/plugin/updateLocale';
import utc from 'dayjs/plugin/utc';
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ClusterOutlined,
  DatabaseOutlined,
  KeyOutlined,
  PrinterOutlined,
  SaveOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { LicenceModal, RestoreDataModal } from './components';
import logo from './public/logo-SM-transparent.png';

require('dayjs/locale/ar-tn');
dayjs.locale('ar-tn');
dayjs.extend(duration);
dayjs.extend(updateLocale);
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.updateLocale('ar-tn', {
  weekStart: 1,
});
const { Header, Content, Footer } = AntLayout;

const Layout: React.FC<any> = (props: any) => {
  const location = useLocation();
  const [nextRoute, setNextRoute] = useState<string>();
  const [nextRouteRequiresLicence, setNextRouteRequiresLicence] =
    useState(false);
  const navigate = useNavigate();
  const [openWarnModal, setOpenWarnModal] = useState(false);
  const [openRestoreDataModal, setOpenRestoreDataModal] = useState(false);
  const [openLicenceModal, setOpenLicenceModal] = useState(false);
  const licence = window.electron.store.get('licence');
  const shouldNavigate = (route: string, requireLicence: boolean = false) => {
    setNextRoute(route);
    if (location.pathname === '/calendar') {
      setNextRouteRequiresLicence(requireLicence);
      return setOpenWarnModal(true);
    }
    if (requireLicence) {
      if (!licence) return setOpenLicenceModal(true);
      return window.electron.ipcRenderer.sendMessage('check-licence', {
        licence,
      });
    } else {
      navigate(route);
    }
  };
  const backupData = () => {
    window.electron.ipcRenderer.sendMessage('backup-data');
  };
  const handleOpenLicenceModal = () => {
    setOpenLicenceModal(true);
  };
  const items: MenuProps['items'] = [
    {
      key: 'data',
      label: 'معطيات عامة',
      icon: <DatabaseOutlined style={{ color: '#E4B1F0' }} />,
      children: [
        {
          key: 'المستوايات',
          label: 'المستوايات',
          onClick: () => shouldNavigate('/levels'),
        },
        {
          key: 'اللأقسام',
          label: 'اللأقسام',
          onClick: () => shouldNavigate('/classes'),
        },
        {
          key: 'المواد',
          label: 'المواد',
          onClick: () => shouldNavigate('/subjects'),
        },
        {
          key: 'الأساتذة',
          label: 'الأساتذة',
          onClick: () => shouldNavigate('/professors'),
        },
        {
          key: 'القاعات',
          label: 'القاعات',
          onClick: () => shouldNavigate('/classrooms'),
        },
        {
          key: 'التوزيع البيداغوجي',
          label: 'التوزيع البيداغوجي',
          onClick: () => shouldNavigate('/prof-distribution'),
        },
        {
          key: 'رزنامة الأسبوع المغلق',
          label: 'رزنامة الأسبوع المغلق',
          onClick: () => navigate('/calendar'),
        },
      ],
    },
    {
      key: 'program',
      label: 'برمجة الأسبوع المغلق',
      icon: <ClusterOutlined style={{ color: '#B7E0FF' }} />,
      children: [
        {
          key: 'حصص المراقبة',
          label: 'برمجة حصص المراقبة',
          onClick: () => shouldNavigate('/surveillance'),
        },
        {
          key: 'برمجة القاعات',
          label: 'برمجة القاعات',
          onClick: () => shouldNavigate('/program-classrooms'),
        },
      ],
    },
    {
      key: 'print',
      label: 'طباعة',
      icon: <PrinterOutlined style={{ color: '#E78F81' }} />,
      children: [
        {
          key: 'calendar',
          label: 'رزنامة الفروض',
          onClick: () => shouldNavigate('/print-calendar', true),
        },
        {
          key: 'استدعاءات الأساتذة',
          label: 'إستدعاءات الأساتذة',
          onClick: () => shouldNavigate('/print-prof-summons', true),
        },
        {
          key: 'قائمة المراقبة الفعلية',
          label: 'قائمة المراقبة الفعلية',
          onClick: () => shouldNavigate('/print-actual-surveillance', true),
        },
        {
          key: 'قائمة الاحتياط',
          label: 'قائمة الاحتياط',
          onClick: () => shouldNavigate('/print-backup-lists', true),
        },
        {
          key: 'رزنامة الأقسام',
          label: 'رزنامة الأقسام',
          onClick: () => shouldNavigate('/print-class-calendar', true),
        },
        {
          key: 'ملفات الامتحانات',
          label: 'ملفات الامتحانات',
          onClick: () => shouldNavigate('/print-exam-files', true),
        },
      ],
    },
    {
      key: 'backup',
      label: 'حفظ/إسترجاع البيانات',
      icon: <SaveOutlined style={{ color: '#86D293' }} />,

      children: [
        {
          key: 'حفظ البيانات',
          label: 'حفظ البيانات',
          onClick: () =>
            Modal.confirm({
              title: 'تأكيد',
              content:
                'سيتم حفظ نسخة من البيانات الحالية على سطح المكتب، لتمكينك من استرجاعها في وقت لاحق',
              onOk: () => backupData(),
              okText: 'واصل',
              cancelText: 'رجوع',
              styles: { content: { direction: 'rtl' } },
              maskClosable: true,
            }),
        },
        {
          key: 'إسترجاع البيانات',
          label: 'إسترجاع البيانات',
          onClick: () => setOpenRestoreDataModal(true),
        },
      ],
    },
    {
      key: 'إدخال مفتاح الاشتراك',
      label: 'إدخال مفتاح الاشتراك',
      onClick: () => handleOpenLicenceModal(),
      icon: <KeyOutlined style={{ color: '#ff8080' }} />,
    },
  ];

  const theme: ThemeConfig = {
    token: {
      colorPrimary: 'var(--color-primary)',
      borderRadius: 3,
      colorText: 'var(--color-text)',
      fontFamily: 'var(--font-primary)',
    },
    components: {
      Layout: {
        headerBg: 'var(--color-primary)',
      },
      Menu: {
        colorBgBase: 'var(--color-primary)',
        darkItemBg: 'var(--color-primary)',
      },
      Input: {
        activeShadow: 'none',
      },
      InputNumber: {
        activeShadow: 'none',
      },
      Select: {
        boxShadow: 'none',
        optionSelectedBg: '#eaeaea',
      },
      Table: {
        rowSelectedBg: '#eaeaea',
        rowHoverBg: '#eaeaea',
        rowSelectedHoverBg: '#eaeaea',
      },
    },
    hashed: false,
  };
  useEffect(() => {
    window.electron.ipcRenderer.on('backed-up-data', (res: any) => {
      if (res.error) {
        console.log(res);
        return notification.error({ message: res.error });
      } else {
        notification.success({
          message: res.message,
          description: `"database_backup" إسم الملف`,
        });
      }
    });

    window.electron.ipcRenderer.on(
      'update-notification',
      (message: any, type: any) => {
        notification.open({
          type: type || 'info',
          message: message,
          key: 'update-notification',
        });
      },
    );

    return () => {
      window.electron.ipcRenderer.removeAllListeners('backed-up-data');
      window.electron.ipcRenderer.removeAllListeners('update-notification');
    };
  }, []);
  useEffect(() => {
    window.electron.ipcRenderer.on('checked-licence', (res: any) => {
      if (res.error) {
        return notification.error({ message: res.error });
      }
      if (res.subscribed) {
        navigate(nextRoute || '/');
      } else {
        return notification.error({
          message: 'الرجاء الاشتراك لفتح هاته الخاصية',
        });
      }
    });
    return () => {
      window.electron.ipcRenderer.removeAllListeners('checked-licence');
    };
  }, [nextRoute]);
  return (
    <>
      <ConfigProvider
        theme={theme}
        direction="rtl"
        notification={{ style: { direction: 'rtl' } }}
        locale={{
          ...locale,
          Calendar: {
            ...locale.DatePicker,
            lang: {
              ...locale.DatePicker?.lang,
              shortWeekDays: ['أحد', 'إث', 'ث', 'إر', 'خم', 'جم', 'سب'],
              now: 'الأن',
              today: 'اليوم',
            },
          },
          Empty: {
            ...locale.Empty,
            description: 'لا توجد بيانات',
          },
          DatePicker: {
            ...locale.DatePicker,
            lang: {
              ...locale.DatePicker?.lang,
              today: 'اليوم',
            },
          } as any,
        }}
      >
        <App
          message={{ rtl: true }}
          notification={{ rtl: true, maxCount: 1, placement: 'topLeft' }}
        >
          <AntLayout>
            <Header style={{ display: 'flex', alignItems: 'center' }}>
              <Menu
                theme="dark"
                mode="horizontal"
                className="header-menu"
                items={items}
                style={{
                  flex: 1,
                }}
              />
              <div onClick={() => shouldNavigate('/')} className="logo">
                <img src={logo} alt="logo" />
              </div>
            </Header>
            <Content>
              <div>{props.children}</div>
            </Content>
            <Footer style={{ textAlign: 'center' }}> الأسبوع المغلق ©</Footer>
            <Modal
              className="warn-modal"
              open={openWarnModal}
              title={
                <Typography.Title level={3}>
                  هل أنت متأكد؟ <WarningOutlined />
                </Typography.Title>
              }
              destroyOnClose
              okButtonProps={{ danger: true, type: 'primary' }}
              okText="اقبل"
              cancelText="رجوع"
              onCancel={() => setOpenWarnModal(false)}
              onOk={() => {
                if (nextRouteRequiresLicence) {
                  if (!licence) {
                    setOpenWarnModal(false);
                    return setOpenLicenceModal(true);
                  } else {
                    setOpenWarnModal(false);
                    setNextRouteRequiresLicence(false);
                    return window.electron.ipcRenderer.sendMessage(
                      'check-licence',
                      {
                        licence,
                      },
                    );
                  }
                } else {
                  setOpenWarnModal(false);
                  navigate(nextRoute || '/');
                }
              }}
            >
              <Typography.Title level={5}>
                ستفقد التغييرات التي أجريتها إذا لم تقم بحفظها!
              </Typography.Title>
            </Modal>
          </AntLayout>
        </App>
      </ConfigProvider>
      {openRestoreDataModal && (
        <RestoreDataModal
          open={openRestoreDataModal}
          setOpen={setOpenRestoreDataModal}
        />
      )}
      {openLicenceModal && (
        <LicenceModal open={openLicenceModal} setOpen={setOpenLicenceModal} />
      )}
    </>
  );
};

export default Layout;
