import { ipcMain } from 'electron';
import { store } from '../store';
ipcMain.on('generate-exams', async function (event, query) {
  try {
    store.set('calendar', query.calendar);
    event.sender.send('generated-exams', {});
  } catch (error) {
    console.log('errr', error);
    event.sender.send('generated-exams', {
      error: 'لقد حدث خطأ !',
    });
  }
});
ipcMain.on('fetch-calendar', async function (event) {
  try {
    const calendar = store.get('calendar');
    event.sender.send('fetched-calendar', {
      calendar,
    });
  } catch (error) {
    event.sender.send('fetched-calendar', {
      error: 'لقد حدث خطأ !',
    });
  }
});
