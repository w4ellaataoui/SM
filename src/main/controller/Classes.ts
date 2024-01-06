import { Class, Level } from './../models';
import { ipcMain } from 'electron';
ipcMain.on('fetch-classes', async function (event, _query) {
  try {
    const { count, rows: data } = await Class.findAndCountAll({
      raw: true,
      nest: true,
      include: Level,
    });
    event.sender.send('fetched-classes', {
      data,
      count,
    });
  } catch (error) {
    event.sender.send('fetched-classes', { error: 'لقد حدث خطأ!' });
    console.log('err', error);
  }
});
ipcMain.on('update-class-size', async function (event, query) {
  try {
    const classInstance = await Class.findByPk(query.id, {
      rejectOnEmpty: true,
    });
    classInstance.size = query.size;
    await classInstance.save();
    event.sender.send('updated-class-size', {
      error: false,
    });
  } catch (error) {
    event.sender.send('updated-class-size', {
      error: 'لقد حدث خطأ في حفظ الحجم!',
    });
  }
});
