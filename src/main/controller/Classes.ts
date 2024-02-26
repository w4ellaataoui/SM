import sequelize from 'sequelize';
import {
  Class,
  Group,
  Level,
  LevelSubject,
  Prof,
  Subject,
  Teaches,
} from './../models';
import { ipcMain } from 'electron';
import { store } from '../store';
import { generateExams } from './Exams';
ipcMain.on('fetch-classes', async function (event, _query) {
  try {
    const { count, rows: data } = await Class.findAndCountAll({
      nest: true,
      include: [
        {
          model: Level,
          include: [{ association: 'studies', through: { attributes: [] } }],
        },
        {
          association: 'groups',
        },
      ],
    });
    event.sender.send('fetched-classes', {
      data: JSON.parse(JSON.stringify(data, null, 2)),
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
      class: { id: classInstance.id, size: classInstance.size },
      error: false,
    });
  } catch (error) {
    event.sender.send('updated-class-size', {
      error: 'لقد حدث خطأ في حفظ الحجم!',
    });
  }
});

/*this function fetches the classes that havent gotten a prof assigned 
for a given subject (as param)
*/
ipcMain.on('fetch-unassigned-classes', async function (event, query) {
  try {
    // Step 1: Fetch LevelSubject rows related to the subjectId
    const levelSubjects = await LevelSubject.findAll({
      where: {
        subjectId: query.subjectId,
      },
      attributes: ['levelId'], // Only fetch the levelId to use in the next query
      raw: true,
    });

    // Extract the levelIds from the result
    const levelIds = levelSubjects.map((row: any) => row.levelId);

    // Step 2: Fetch Class instances related to the obtained levelIds
    const classes = await Class.findAll({
      nest: true,
      where: {
        LevelId: levelIds,
        id: {
          [sequelize.Op.notIn]: sequelize.literal(`
        (SELECT "classId" FROM "Teaches"
          WHERE "subjectProfId" IN
            (SELECT "SubjectProf"."id"
              FROM "SubjectProf"
              WHERE "subjectId" = ${query.subjectId}
              AND "classId" = "Class"."id")
        )
      `),
        },
      },
      include: [
        {
          model: Level,
          include: [
            {
              association: 'studies',
              through: {
                attributes: [],
              },
            },
          ],
        },
      ],
    });
    event.sender.send('fetched-unassigned-classes', {
      data: JSON.parse(JSON.stringify(classes, null, 2)),
    });
  } catch (error) {
    event.sender.send('fetched-classes', { error: 'لقد حدث خطأ!' });
    console.log('err', error);
  }
});
ipcMain.on('assign-prof-to-classes', async function (event, data) {
  try {
    const assignments = await Teaches.bulkCreate(
      data.classes.map((classId: number) => ({
        classId: classId,
        subjectProfId: data.subjectProfId,
      })),
    );

    event.sender.send('assigned-prof-to-class', {
      data: JSON.parse(JSON.stringify(assignments, null, 2)),
    });
  } catch (error) {
    event.sender.send('assigned-prof-to-class', { error: 'لقد حدث خطأ!' });
    console.log('err', error);
  }
});
ipcMain.on('fetch-class-profs', async function (event, query) {
  try {
    const classes = await Class.findByPk(query.classId, {
      nest: true,
      include: [
        {
          association: 'teachedBy',
          through: { attributes: [] },
          include: [
            {
              model: Prof,
              include: [{ association: 'speciality', attributes: ['name'] }],
            },
            {
              model: Subject,
            },
          ],
        },
      ],
    });
    event.sender.send('fetched-class-profs', {
      data: JSON.parse(JSON.stringify(classes, null, 2)),
    });
  } catch (error) {
    event.sender.send('fetched-class-profs', { error: 'لقد حدث خطأ!' });
    console.log('err', error);
  }
});
ipcMain.on('toggle-class-groups', async function (event, query) {
  try {
    const classToUpdate = await Class.findByPk(query.classId, {
      rejectOnEmpty: true,
    });
    if (query.divided) {
      if (!classToUpdate.size)
        return event.sender.send('toggled-class-groups', {
          error: 'لقد حدث خطأ!',
        });
      classToUpdate.set('divided', query.divided);
      const dividedSize = Math.floor(classToUpdate.size / 2);
      const groups = [dividedSize, classToUpdate.size - dividedSize].map(
        (size, index) => ({
          name: `${index + 1} فوج ‎${classToUpdate.name}`,
          size,
          classId: classToUpdate.id,
        }),
      );
      const created = await Group.bulkCreate(groups);
      event.sender.send('toggled-class-groups', {
        data: JSON.parse(JSON.stringify(created, null, 2)),
      });
    } else {
      classToUpdate.set('divided', query.divided);
      const deleted = await Group.destroy({
        where: {
          ClassId: query.classId,
        },
      });
      event.sender.send('toggled-class-groups', {
        data: JSON.parse(JSON.stringify(deleted, null, 2)),
      });
    }
    await classToUpdate.save();
    const calendar = store.get('calendar');
    //if the calendar is programmed regenerate exams
    if (calendar) generateExams(calendar);
  } catch (error) {
    event.sender.send('toggled-class-groups', { error: 'لقد حدث خطأ!' });
    console.log('err', error);
  }
});
