import {
  app,
  Menu,
  shell,
  BrowserWindow,
  MenuItemConstructorOptions,
} from 'electron';

interface DarwinMenuItemConstructorOptions extends MenuItemConstructorOptions {
  selector?: string;
  submenu?: DarwinMenuItemConstructorOptions[] | Menu;
}

export default class MenuBuilder {
  mainWindow: BrowserWindow;

  constructor(mainWindow: BrowserWindow) {
    this.mainWindow = mainWindow;
  }

  buildMenu(): Menu {
    if (
      process.env.NODE_ENV === 'development' ||
      process.env.DEBUG_PROD === 'true'
    ) {
      this.setupDevelopmentEnvironment();
    }

    const template = this.buildDefaultTemplate();

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);

    return menu;
  }

  setupDevelopmentEnvironment(): void {
    this.mainWindow.webContents.on('context-menu', (_, props) => {
      const { x, y } = props;

      Menu.buildFromTemplate([
        {
          label: 'Inspect element',
          click: () => {
            this.mainWindow.webContents.inspectElement(x, y);
          },
        },
      ]).popup({ window: this.mainWindow });
    });
  }

  buildDefaultTemplate() {
    const templateDefault = [
      {
        label: '&النافذة',
        submenu: [
          {
            label: 'تحديث',
            accelerator: 'Ctrl + R',
            click: () => {
              this.mainWindow.webContents.reload();
            },
          },

          {
            label: '&غلق',
            accelerator: 'Alt + F4',
            click: () => {
              this.mainWindow.close();
            },
          },
        ],
      },
      {
        label: 'مساعدة',
        submenu: [
          {
            label: 'معرفة المزيد',
            click() {
              shell.openExternal('https://electronjs.org');
            },
          },
        ],
      },
    ];

    return templateDefault;
  }
}
