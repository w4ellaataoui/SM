import {
  BrowserWindow,
  MessageBoxOptions,
  dialog,
  ipcRenderer,
} from 'electron';
import { autoUpdater } from 'electron-updater';

export class UpdateNotifier {
  private window: BrowserWindow | null = null;

  constructor(window: BrowserWindow, logger: any) {
    this.window = window;
    autoUpdater.logger = logger;
    // Configure update server
    autoUpdater.setFeedURL({
      provider: 'github', // Or any other provider you're using
      owner: 'waellaataoui',
      repo: 'SM',
      private: true,
      token:
        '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',
    });
    logger.info('Update class configured.');
    autoUpdater.checkForUpdatesAndNotify();
    this.setupAutoUpdater();
  }

  private setupAutoUpdater() {
    autoUpdater.on('checking-for-update', () => {
      autoUpdater.logger?.info('Checking for updates...');
      // this.sendNotification('جاري التحقق من التحديثات...');
    });

    autoUpdater.on('update-available', (info) => {
      autoUpdater.logger?.info('update avaiable...');

      const options: MessageBoxOptions = {
        type: 'info',
        title: 'تحديث البرنامج',
        message: 'يوجد تحديث جديد. هل تريد تنزيله وتثبيته؟',
        buttons: ['نعم', 'لا'],
      };

      dialog.showMessageBox(this.window!, options).then((result) => {
        if (result.response === 0) {
          autoUpdater.downloadUpdate();
        }
      });
    });

    autoUpdater.on('update-not-available', () => {
      autoUpdater.logger?.info('no update');
      // this.sendNotification('لا توجد تحديثات متاحة.');
    });

    autoUpdater.on('error', (err) => {
      autoUpdater.logger?.info('error' + err.message);

      this.sendNotification('حدث خطأ أثناء التحقق من التحديثات:', 'error');
    });

    autoUpdater.on('download-progress', (progressObj) => {
      autoUpdater.logger?.info('progress' + progressObj.percent);
      if (progressObj.percent && progressObj.percent % 5 === 0) {
        this.sendNotification(`جاري تحميل التحديث: ${progressObj.percent}%`);
      }
    });

    autoUpdater.on('update-downloaded', () => {
      autoUpdater.logger?.info('update downloaded');

      const options: MessageBoxOptions = {
        type: 'info',
        title: 'تم تنزيل التحديث',
        message: 'تم تنزيل التحديث. هل تريد إعادة فتح البرنامج وتثبيته الآن؟',
        buttons: ['نعم', 'لا'],
      };

      dialog.showMessageBox(this.window!, options).then((result) => {
        if (result.response === 0) {
          autoUpdater.quitAndInstall();
        }
      });
    });
  }

  private sendNotification(message: string, type: string = 'info') {
    this.window?.webContents.send('update-notification', message, type);
  }
}
