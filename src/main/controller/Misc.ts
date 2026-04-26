import dayjs from 'dayjs';
import { app, ipcMain } from 'electron';
import { store } from '../store';
import { getDbPath } from '../db';
import AdmZip from 'adm-zip';
import os from 'os';

const path = require('path');
const fs = require('fs');
const fsp = fs.promises;

ipcMain.on('backup-data', async function (event, _query) {
  try {
    const sourcePath = getDbPath();
    const timestamp = dayjs().format('DD-MM-YYYY_HH-mm');

    // Get the path of the user's Desktop
    const desktopPath = app.getPath('desktop');
    const zipPath = path.join(
      desktopPath,
      `backup-semaine-bloquée-${timestamp}.zip`,
    );

    // Create a temp folder for staging files
    const tempDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'sm-backup-'));

    const dbTempPath = path.join(tempDir, 'database.sqlite');
    const storeTempPath = path.join(tempDir, 'store.json');

    const storeBackup = {
      calendar: store.get('calendar'),
      trimester: store.get('trimester'),
      backupPercentage: store.get('backupPercentage'),
      'exams-range': store.get('exams-range'),
      school: store.get('school'),
    };

    // Copy the database file to temp
    await fsp.copyFile(sourcePath, dbTempPath);

    // Write the store JSON file to temp
    const storeJsonString = JSON.stringify(storeBackup, null, 2);
    await fsp.writeFile(storeTempPath, storeJsonString, 'utf8');

    // Create zip archive with both files
    const zip = new AdmZip();
    zip.addLocalFile(dbTempPath, '', 'database.sqlite');
    zip.addLocalFile(storeTempPath, '', 'store.json');
    zip.writeZip(zipPath);

    // Clean up temp folder
    await fsp.rm(tempDir, { recursive: true, force: true });

    event.sender.send('backed-up-data', {
      message: `لقد تم حفظ النسخة الاحتياطية: ${path.basename(zipPath)}`,
    });
  } catch (err: any) {
    console.error('Error during backup:', err);
    event.sender.send('backed-up-data', {
      error: 'لقد حدث خطأ أثناء نسخ البيانات!',
    });
  }
});
ipcMain.on('restore-data', async (event, filePath) => {
  try {
    const destinationPath = getDbPath();

    // Create a temp folder for extraction
    const tempDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'sm-restore-'));

    // Extract the zip file
    const zip = new AdmZip(filePath);
    zip.extractAllTo(tempDir, true);

    // Find the extracted files (they should be named database.sqlite and store.json inside the zip)
    const extractedDbPath = path.join(tempDir, 'database.sqlite');
    const extractedStorePath = path.join(tempDir, 'store.json');

    // Verify both files exist
    if (!fs.existsSync(extractedDbPath)) {
      throw new Error('ملف قاعدة البيانات غير موجود في الأرشيف');
    }
    if (!fs.existsSync(extractedStorePath)) {
      throw new Error('ملف الإعدادات غير موجود في الأرشيف');
    }

    // Copy the database file to destination
    await fsp.copyFile(extractedDbPath, destinationPath);

    // Read and restore the store JSON file
    const storeData = await fsp.readFile(extractedStorePath, 'utf8');
    const restoredStore = JSON.parse(storeData);
    Object.keys(restoredStore).forEach((key) =>
      store.set(key, restoredStore[key]),
    );

    // Clean up temp folder
    await fsp.rm(tempDir, { recursive: true, force: true });

    event.sender.send('restored-data', {
      message: 'لقد تم إسترجاع البيانات بنجاح!',
    });
  } catch (err: any) {
    console.error('Error during restore:', err);
    event.sender.send('restored-data', {
      error: err?.message || 'لقد حدث خطأ أثناء إسترجاع البيانات!',
    });
  }
});
