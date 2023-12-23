import { Subject } from './../models';
import { app, ipcMain, dialog } from 'electron';
import { sequelize } from '../db';
import { Op } from 'sequelize';
ipcMain.on('fetch-subjects', async function (event, query) {
  console.log('subjects query', query);
  const { count, rows: data } = await Subject.findAndCountAll({ raw: true });
  console.log(data);
  event.sender.send('fetched-subjects', { data, count });
});
