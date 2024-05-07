import { ipcMain } from 'electron';
import { Classroom } from '../models/Classroom';
import { Exam } from '../models';

ipcMain.on('fetch-classrooms', async function (event, _query) {
  try {
    const { count, rows: data } = await Classroom.findAndCountAll({
      nest: true,
      include: [
        {
          model: Exam,
        },
      ],
    });
    event.sender.send('fetched-classrooms', {
      data: JSON.parse(JSON.stringify(data, null, 2)),
      count,
    });
  } catch (error) {
    event.sender.send('fetched-classrooms', { error: 'لقد حدث خطأ!' });
    console.log('err', error);
  }
});
ipcMain.on('add-classroom', async function (event, data) {
  try {
    const classroom = await Classroom.create(data.classroom);
    event.sender.send('added-classroom', classroom.toJSON());
  } catch (error) {
    event.sender.send('added-classroom', { error: 'لقد حدث خطأ!' });
  }
});
ipcMain.on('update-classroom', async function (event, data) {
  try {
    const classroom = await Classroom.findByPk(data.id, {
      rejectOnEmpty: true,
    });
    await classroom.update(data.classroom);
    event.sender.send('classroom-updated', classroom.toJSON());
  } catch (error) {
    event.sender.send('classroom-updated', { error: 'لقد حدث خطأ!' });
  }
});
ipcMain.on('delete-classroom', async function (event, id) {
  try {
    await Classroom.destroy({
      where: { id },
    });

    event.sender.send('classroom-deleted', id);
  } catch (error) {
    event.sender.send('classroom-deleted', { error: 'لقد حدث خطأ!' });
  }
});
