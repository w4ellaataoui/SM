import React from 'react';
import { Layout as AntLayout, Menu, ConfigProvider, App } from 'antd';
import { ThemeConfig } from 'antd/es/config-provider/context';
import { MenuItemType } from 'antd/es/menu/hooks/useItems';
import { useNavigate } from 'react-router-dom';

const { Header, Content, Footer } = AntLayout;

const Layout: React.FC<any> = (props: any) => {
  const navigate = useNavigate();
  const items: MenuItemType[] = [
    {
      key: 'matieres',
      label: 'matieres',
      onClick: () => navigate('/subjects'),
    },
    {
      key: 'proffesseurs',
      label: 'proffesseurs',
    },
  ];

  const theme: ThemeConfig = {
    token: {
      colorPrimary: '#000',
      borderRadius: 3,
      colorText: '#000  ',
      fontFamily: "'Poppins', sans-serif",
    },
    components: {
      Layout: {
        // colorBgBase: '#eaeaea',
        // headerBg: '#eaeaea',
      },
      Menu: {
        // colorBgBase: '#fff',
      },
    },
    hashed: false,
  };
  return (
    <ConfigProvider theme={theme}>
      <App>
        <AntLayout>
          <Header style={{ display: 'flex', alignItems: 'center' }}>
            <div onClick={() => navigate('/')} className="logo">
              logo
            </div>
            <Menu
              theme="dark"
              mode="horizontal"
              items={items}
              style={{
                flex: 1,
                justifyContent: 'flex-end',
              }}
            />
          </Header>
          <Content>
            {/* <Breadcrumb style={{ margin: '16px 0' }}>
            
          </Breadcrumb> */}
            <div>{props.children}</div>
          </Content>
          <Footer style={{ textAlign: 'center' }}>
            Ant Design ©2023 Created by Ant UED
          </Footer>
        </AntLayout>
      </App>
    </ConfigProvider>
  );
};

export default Layout;
