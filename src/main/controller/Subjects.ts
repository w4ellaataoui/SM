import { Subject } from './../models';
import { app, ipcMain, dialog } from 'electron';
ipcMain.on('fetch-subjects', async function (event, query) {
  const { count, rows: data } = await Subject.findAndCountAll({ raw: true });
  event.sender.send('fetched-subjects', { data, count });
});
