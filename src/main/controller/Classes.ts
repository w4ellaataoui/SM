import sequelize from 'sequelize';
import {
  Backup,
  Class,
  Exam,
  Group,
  Level,
  LevelSubject,
  Prof,
  Subject,
  Teaches,
} from './../models';
import { dialog, ipcMain, MessageBoxOptions } from 'electron';
import { store } from '../store';
import { generateExams } from './Exams';
import { Op } from 'sequelize';
import { mainWindow } from '../main';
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
      order: [
        [{ model: Level, as: 'level' }, 'id', 'ASC'], // Order by Profile's age in ascending order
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
      include: [{ model: Group, as: 'groups' }],
    });
    classInstance.size = query.size;
    console.log('groups', classInstance.get('groups'));
    const groups: any = classInstance.get('groups');
    if (classInstance.divided) {
      const firstGroupSize = groups[0].size;
      groups[1].size = classInstance.size! - firstGroupSize;
      await groups[1].save();
    }
    await classInstance.save();
    event.sender.send('updated-class-size', {
      class: { id: classInstance.id, size: classInstance.size },
      updatedGroup: classInstance.divided
        ? { id: groups[1].id, size: groups[1].size }
        : null,
      error: false,
    });
  } catch (error) {
    console.log('ee', error);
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
      order: [
        [{ model: Level, as: 'level' }, 'id', 'ASC'], // Order by Profile's age in ascending order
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
ipcMain.on('remove-prof-from-class', async function (event, id) {
  try {
    await Teaches.destroy({
      where: { id },
    });

    event.sender.send('removed-prof-from-class', {
      data: id,
    });
  } catch (error) {
    event.sender.send('removed-prof-from-class', { error: 'لقد حدث خطأ!' });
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
    const calendar = store.get('calendar');
    const trimester: any = store.get('trimester');
    if (calendar) {
      const assignedExams: any = await Exam.count({
        //@ts-ignore
        where: {
          [Op.or]: [
            {
              observerId: {
                [Op.not]: null,
              },
            },
            {
              classroomId: {
                [Op.not]: null,
              },
            },
          ],
        },
      });
      const assignedBackups: any = await Backup.count({
        //@ts-ignore
        where: {
          //@ts-ignore
          profId: {
            [Op.not]: null,
          },
        },
      });
      const options: MessageBoxOptions = {
        type: 'warning',
        buttons: ['موافق', 'رجوع'],
        defaultId: 0,
        title: '!إحذر',
        message: '! إذا غيرت الرزنامة الآن ستفقد برمجة حصص المراقبة والقاعات',
      };
      if (assignedBackups || assignedExams) {
        // inform the user that all programming will be lost
        dialog.showMessageBox(mainWindow!, options).then(async (response) => {
          if (response.response === 0) {
            await toggleClassGroups(event, query.classId, query.divided);
            //regenerate exams coz groups changed
            generateExams(calendar, trimester);
          } else {
            // User clicked No or closed the dialog
            return event.sender.send('toggled-class-groups', {
              aborted: true,
              classId: query.classId,
              divided: query.divided,
            });
          }
        });
      } else {
        await toggleClassGroups(event, query.classId, query.divided);
        //regenerate exams coz groups changed
        generateExams(calendar, trimester);
      }
    } else {
      await toggleClassGroups(event, query.classId, query.divided);
    }
  } catch (error) {
    event.sender.send('toggled-class-groups', { error: 'لقد حدث خطأ!' });
    console.log('err', error);
  }
});
const toggleClassGroups = async (
  event: Electron.IpcMainEvent,
  classId: string,
  divided: boolean,
) => {
  const classToUpdate = await Class.findByPk(classId, {
    rejectOnEmpty: true,
  });
  if (divided) {
    if (!classToUpdate.size)
      return event.sender.send('toggled-class-groups', {
        error: 'لقد حدث خطأ!',
      });
    classToUpdate.set('divided', divided);
    const dividedSize = Math.floor(classToUpdate.size / 2);
    const groups = [dividedSize, classToUpdate.size - dividedSize].map(
      (size, index) => ({
        name: `${index + 1} فوج ‎${classToUpdate.name}`,
        size,
        classId: classToUpdate.id,
      }),
    );
    const created = await Group.bulkCreate(groups);
    await classToUpdate.save();

    event.sender.send('toggled-class-groups', {
      data: JSON.parse(JSON.stringify(created, null, 2)),
    });
  } else {
    classToUpdate.set('divided', divided);
    const deleted = await Group.destroy({
      where: {
        ClassId: classId,
      },
    });
    await classToUpdate.save();

    event.sender.send('toggled-class-groups', {
      data: JSON.parse(JSON.stringify(deleted, null, 2)),
    });
  }
};
