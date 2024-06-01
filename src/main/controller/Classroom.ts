import { ipcMain } from 'electron';
import { Classroom } from '../models/Classroom';
import { Exam } from '../models';
import { Op } from 'sequelize';

ipcMain.on('fetch-classrooms', async function (event, _query) {
  try {
    const { count, rows: data } = await Classroom.findAndCountAll({
      nest: true,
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
ipcMain.on(
  'fetch-available-classrooms',
  async function (event, startDate, endDate) {
    try {
      const data = await Classroom.findAll({
        include: [
          {
            model: Exam,
            as: 'exams',
            required: false,
            where: {
              [Op.or]: [
                {
                  startDate: {
                    [Op.between]: [startDate, endDate],
                  },
                },
                {
                  endDate: {
                    [Op.between]: [startDate, endDate],
                  },
                },
                {
                  startDate: {
                    [Op.lte]: startDate,
                  },
                  endDate: {
                    [Op.gte]: endDate,
                  },
                },
              ],
            },
          },
        ],
        where: {
          '$exams.id$': null,
        },
        nest: true,
      });

      event.sender.send('fetched-available-classrooms', {
        data: JSON.parse(JSON.stringify(data, null, 2)),
      });
    } catch (error) {
      event.sender.send('fetched-available-classrooms', {
        error: 'لقد حدث خطأ!',
      });
      console.log('err', error);
    }
  },
);
ipcMain.on('assign-classroom', async function (event, examId, classroomId) {
  try {
    const exam = await Exam.findByPk(examId, {
      rejectOnEmpty: true,
    });
    exam.set('classroomId', classroomId);
    await exam.save();
    event.sender.send('assigned-classroom', exam.toJSON());
  } catch (error) {
    event.sender.send('assigned-classroom', { error: 'لقد حدث خطأ!' });
  }
});
