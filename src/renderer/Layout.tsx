import React from 'react';
import {
  Layout as AntLayout,
  Menu,
  ConfigProvider,
  App,
  MenuProps,
} from 'antd';
import { ThemeConfig } from 'antd/es/config-provider/context';
import { MenuItemType } from 'antd/es/menu/hooks/useItems';
import { useNavigate } from 'react-router-dom';

const { Header, Content, Footer } = AntLayout;

const Layout: React.FC<any> = (props: any) => {
  const navigate = useNavigate();
  const items: MenuProps['items'] = [
    {
      key: 'matieres',
      label: 'معطيات عامة',
      children: [
        {
          key: 'المستوايات',
          label: 'المستوايات',
          onClick: () => navigate('/levels'),
        },
        {
          key: 'اللأقسام',
          label: 'اللأقسام',
          onClick: () => navigate('/classes'),
        },
        {
          key: 'المواد',
          label: 'المواد',
          onClick: () => navigate('/subjects'),
        },
        {
          key: 'الأساتذة',
          label: 'الأساتذة',
          onClick: () => navigate('/professors'),
        },
        {
          key: 'التوزيع البيداغوجي',
          label: 'التوزيع البيداغوجي',
          onClick: () => navigate('/prof-distribution'),
        },
        {
          key: 'رزنامة الأسبوع المغلق',
          label: 'رزنامة الأسبوع المغلق',
          onClick: () => navigate('/calendar'),
        },
      ],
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
  return (
    <ConfigProvider theme={theme} direction="rtl">
      <App message={{ rtl: true }} notification={{ rtl: true }}>
        <AntLayout>
          <Header style={{ display: 'flex', alignItems: 'center' }}>
            <Menu
              theme="dark"
              mode="horizontal"
              items={items}
              style={{
                flex: 1,
              }}
            />
            <div onClick={() => navigate('/')} className="logo">
              logo
            </div>
          </Header>
          <Content>
            <div>{props.children}</div>
          </Content>
          <Footer style={{ textAlign: 'center' }}> الأسبوع المغلق ©</Footer>
        </AntLayout>
      </App>
    </ConfigProvider>
  );
};

export default Layout;
