/* eslint global-require: off, no-console: off, promise/always-return: off */

/**
 * This module executes inside of electron's main process. You can start
 * electron renderer process from here and communicate with the other processes
 * through IPC.
 *
 * When running `npm run build` or `npm run build:main`, this file is compiled to
 * `./src/main.js` using webpack. This gives us some performance wins.
 */
require('dotenv').config();

//Store
import './store';
//controllers
import './controller/Subjects';
import './controller/Levels';
import './controller/Classes';
import './controller/Profs';
import './controller/Groups';
import './controller/Exams';
import './controller/Surveillance';
import './controller/Classroom';
import './controller/Misc';
import './controller/Licence';

import fs from 'fs';
import path from 'path';
import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';
import {
  BrowserWindow,
  app,
  dialog,
  globalShortcut,
  ipcMain,
  screen,
  shell,
} from 'electron';
import log from 'electron-log';
import { autoUpdater } from 'electron-updater';
import sequelize_fixtures from 'sequelize-fixtures';
import { UpdateNotifier } from './UpdateNotifier';
import { sequelize } from './db';
import MenuBuilder from './menu';
import { store } from './store';
import {
  cacheLicence,
  checkLicence,
  removeCachedLicence,
  resolveHtmlPath,
} from './util';

dayjs.extend(utc);
dayjs.extend(timezone);

export let mainWindow: BrowserWindow | null = null;
const isProd = process.env.NODE_ENV === 'production';

if (isProd) {
  const sourceMapSupport = require('source-map-support');
  sourceMapSupport.install();
}

const isDebug =
  process.env.NODE_ENV === 'development' || process.env.DEBUG_PROD === 'true';

if (isDebug || true) {
  require('electron-debug')();
}
// Create the logs directory if it doesn't exist
const logsDir = app.isPackaged
  ? path.join(process.resourcesPath, 'logs')
  : path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}
log.transports.file.level = 'info';

const installExtensions = async () => {
  const installer = require('electron-devtools-installer');
  const forceDownload = !!process.env.UPGRADE_EXTENSIONS;
  const extensions = ['REACT_DEVELOPER_TOOLS'];

  return installer
    .default(
      extensions.map((name) => installer[name]),
      forceDownload,
    )
    .catch(console.log);
};

const createWindow = async () => {
  log.transports.file.resolvePath = () => path.join(logsDir, 'main.log');

  log.info('App starting...');
  log.info('packaged:' + app.isPackaged);
  log.info(path.join(process.resourcesPath, 'assets', 'data.json'));
  sequelize
    .sync()
    .then(async () => {
      console.log('db synced');
      // Seed Database
      log.info('db synced:');

      sequelize_fixtures
        .loadFile(
          app.isPackaged
            ? path.join(process.resourcesPath, 'assets', 'data.json')
            : path.join(__dirname + '/' + 'data.json'),
          sequelize.models,
        )
        .then(function () {
          // doStuffAfterLoad
          log.info('data loaded');
          console.log('data loaded');
        })
        .catch((e: any) => {
          console.log('fix errr', e);
          log.info('err load json:' + e);
        });
    })
    .catch((err: any) => {
      console.log('db err', err);
      log.info('err sync  dv:' + err);
    });
  if (isDebug) {
    await installExtensions();
  }

  const RESOURCES_PATH = app.isPackaged
    ? path.join(process.resourcesPath, 'assets')
    : path.join(__dirname, '../../assets');

  const getAssetPath = (...paths: string[]): string => {
    return path.join(RESOURCES_PATH, ...paths);
  };
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    show: false,
    width,
    height,
    icon: getAssetPath('logo-SM.png'),
    webPreferences: {
      preload: app.isPackaged
        ? path.join(__dirname, 'preload.js')
        : path.join(__dirname, '../../.erb/dll/preload.js'),
    },
  });

  mainWindow.loadURL(resolveHtmlPath('index.html'));

  mainWindow.on('ready-to-show', async () => {
    if (!mainWindow) {
      throw new Error('"mainWindow" is not defined');
    }
    try {
      //restore DB after update
      const isUpdateInstalled = store.get('update-installed');
      if (isUpdateInstalled) {
        try {
          const homeDirectory = app.getPath('home');
          const dbBackupFilePath = path.join(homeDirectory, 'database.sqlite');

          const destinationPath = path.join(process.cwd() + '/database.sqlite');
          log.info(
            'recovering database after update ' +
              dbBackupFilePath +
              ' to ' +
              destinationPath,
          );
          fs.copyFileSync(dbBackupFilePath, destinationPath);
          fs.unlinkSync(dbBackupFilePath);
          // todo delete updater files async!?
          // Reset the update flag
          store.set('update-installed', false);
        } catch (err) {
          log.info('Error during database restoration:' + err);
        }
      }
      const licence = store.get('licence') as string;
      if (licence) {
        await checkLicence(licence, true);
      }
    } catch (error: any) {
      console.log(error);
      dialog.showMessageBoxSync(mainWindow, {
        type: 'error',
        buttons: ['غلق'],
        title: 'لقد حدث خطأ',
        message: error.message,
      });
      removeCachedLicence();
    }
    log.info('app version' + app.getVersion());
    if (process.env.START_MINIMIZED) {
      mainWindow.minimize();
    } else {
      mainWindow.maximize();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
  ipcMain.on('reload-app', (event) => {
    mainWindow?.webContents.reload();
  });
  mainWindow.on('close', function (event) {
    const isUpdating = store.get('isUpdating');
    if (
      app.isPackaged &&
      mainWindow &&
      !mainWindow.isDestroyed() &&
      !isUpdating
    ) {
      event.preventDefault(); // Prevent the window from closing immediately

      // Display a confirmation dialog
      const choice = dialog.showMessageBoxSync(mainWindow, {
        type: 'question',
        buttons: ['نعم ', 'لا'],
        title: 'تأكيد الخروج',
        message: 'هل أنت متأكد من رغبتك في الخروج?',
      });

      // If the user chooses 'Yes', close the window and quit the app
      if (choice === 0) {
        mainWindow.destroy();
        app.quit();
      }
    } else {
      mainWindow?.destroy();
      app.quit();
    }
  });
  const menuBuilder = new MenuBuilder(mainWindow);
  menuBuilder.buildMenu();

  // Open urls in the user's browser
  mainWindow.webContents.setWindowOpenHandler((edata) => {
    shell.openExternal(edata.url);
    return { action: 'deny' };
  });
};

/**
 * Add event listeners...
 */

app.on('window-all-closed', () => {
  // Respect the OSX convention of having the application in memory even
  // after all windows have been closed
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app
  .whenReady()
  .then(() => {
    createWindow();
    if (mainWindow) {
      new UpdateNotifier(mainWindow, log);
    }
    app.on('activate', () => {
      // On macOS it's common to re-create a window in the app when the
      // dock icon is clicked and there are no other windows open.
      if (mainWindow === null) createWindow();
    });
    // Register a global shortcut for opening DevTools
    globalShortcut.register('CommandOrControl+Shift+I', () => {
      if (mainWindow) {
        mainWindow.webContents.openDevTools();
      }
    });

    // Deregister shortcuts when all windows are closed
    app.on('will-quit', () => {
      globalShortcut.unregisterAll();
    });
  })
  .catch(console.log);
