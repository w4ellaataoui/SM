import dayjs from 'dayjs';
import { app, ipcMain } from 'electron';
import { store } from '../store';
const path = require('path');
const fs = require('fs');

ipcMain.on('backup-data', async function (event, _query) {
  const sourcePath = path.join(process.cwd() + '/database.sqlite');

  // Get the path of the user's Desktop
  const desktopPath = app.getPath('desktop');
  const destinationPath = path.join(
    desktopPath,
    `database_backup-${dayjs().format('DD-MM-YYYY_HH-mm')}.sqlite`,
  );
  //todo save store data in a temp file
  const storeBackup = {
    calendar: store.get('calendar'),
    trimester: store.get('trimester'),
    backupPercentage: store.get('backupPercentage'),
    'exams-range': store.get('exams-range'),
    school: store.get('school'),
  };
  console.log('store', storeBackup);
  // Copy the file from app's directory to the Desktop
  fs.copyFile(sourcePath, destinationPath, (err: any) => {
    if (err) {
      console.error('Error during backup:', err);
      return event.sender.send('backed-up-data', {
        error: 'لقد حدت خطأ أثناء نسخ البيانات!',
      });
    }
  });
  const storeJsonString = JSON.stringify(storeBackup, null, 2);
  // Get the system's temp directory
  const tempDirectory = app.getPath('temp');
  // Define the path for the JSON file
  const storeBackupFilePath = path.join(tempDirectory, 'SM_Store_Backup.json');

  // Write the JSON string to a file in the temp directory
  fs.writeFile(storeBackupFilePath, storeJsonString, 'utf8', (err: Error) => {
    if (err) {
      console.error('Error writing JSON file:', err);
      return event.sender.send('backed-up-data', {
        error: 'لقد حدت خطأ أثناء نسخ البيانات!',
        log: storeBackupFilePath,
      });
    }
    console.log(`JSON file successfully saved to ${storeBackupFilePath}`);
    return event.sender.send('backed-up-data', {
      message: 'لقد تم حفظ البيانات على سطح المكتب!',
    });
  });
});
ipcMain.on('restore-data', async (event, filePath) => {
  const destinationPath = path.join(process.cwd() + '/database.sqlite');

  // Move the file to the app directory and rename it to database.sqlite
  await fs.copyFile(filePath, destinationPath, (err: any) => {
    if (err) {
      console.error('Error during restore:', err);
      return event.sender.send('restored-data', {
        error: 'لقد حدت خطأ أثناء إسترجاع البيانات!',
      });
    }
    console.log('Database restored successfully!', filePath, destinationPath);
  });
  const tempDirectory = app.getPath('temp');

  // Define the path to the JSON file
  const storeBackupfilePath = path.join(tempDirectory, 'SM_Store_Backup.json');

  // Read the JSON file from the temp directory
  await fs.readFile(
    storeBackupfilePath,
    'utf8',
    (err: Error, storeData: any) => {
      if (err) {
        console.error('Error reading the JSON file:', err);
        return event.sender.send('restored-data', {
          error: 'لقد حدت خطأ أثناء إسترجاع البيانات!',
        });
      }

      try {
        // Parse the JSON data into a JavaScript object
        const restoredStore = JSON.parse(storeData);
        Object.keys(restoredStore).forEach((key) =>
          store.set(key, restoredStore[key]),
        );
        return event.sender.send('restored-data', {
          message: 'لقد تم إسترجاع البيانات !',
        });
      } catch (parseError) {
        console.error('Error parsing JSON:', parseError);
        return event.sender.send('restored-data', {
          error: 'لقد حدت خطأ أثناء إسترجاع البيانات!',
        });
      }
    },
  );
});
