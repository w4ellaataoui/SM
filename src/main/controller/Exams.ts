import dayjs from 'dayjs';
import { MessageBoxOptions, dialog, ipcMain } from 'electron';
import { Op } from 'sequelize';
import { mainWindow } from '../main';
import {
  Backup,
  Class,
  ClassModel,
  Exam,
  Group,
  GroupModel,
  Level,
  LevelSubject,
  Prof,
  Subject,
} from '../models';
import { store } from '../store';
import { customRTLCompareExams } from '../util';
const arLocale = require('dayjs/locale/ar');

function groupExamsByLevel(exams: any[]) {
  return exams.reduce((acc: any, exam: any) => {
    const level = exam.Class.Level.name;
    const startDate = dayjs(exam.startDate).format('YYYY-MM-DD HH:mm');

    if (!acc[level]) {
      acc[level] = [];
    }

    // Only add if no exam with same startDate exists
    const hasExamAtSameTime = acc[level].some(
      (existingExam: any) =>
        dayjs(existingExam.startDate).format('YYYY-MM-DD HH:mm') === startDate,
    );

    if (!hasExamAtSameTime) {
      acc[level].push(exam);
    }

    return acc;
  }, {});
}

ipcMain.on('generate-exams', async function (event, query) {
  try {
    // inform the user that all programming will be lost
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
      dialog.showMessageBox(mainWindow!, options).then(async (response) => {
        if (response.response === 0) {
          await generateExams(query.calendar, query.trimester);
          event.sender.send('generated-exams', {});
        } else {
          // User clicked No or closed the dialog
          return;
        }
      });
    } else {
      await generateExams(query.calendar, query.trimester);
      store.set('exams-range', [query.examsRange[0], query.examsRange[1]]);
      event.sender.send('generated-exams', {});
    }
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
    const trimester = store.get('trimester');

    event.sender.send('fetched-calendar', {
      calendar,
      trimester,
    });
  } catch (error) {
    event.sender.send('fetched-calendar', {
      error: 'لقد حدث خطأ !',
    });
  }
});
ipcMain.on('reset-calendar', async function (event) {
  try {
    store.delete('calendar');
    Exam.destroy({
      where: {},
    });
    Backup.destroy({
      where: {},
    });
    event.sender.send('removed-calendar', {});
  } catch (error) {
    event.sender.send('removed-calendar', {
      error: 'لقد حدث خطأ !',
    });
  }
});
export const generateExams = async (calendar: any, trimester: number) => {
  try {
    store.set('calendar', calendar);
    store.set('trimester', trimester);
    store.delete('backupPercentage');
    await Exam.destroy({ where: {} });
    await Backup.destroy({ where: {} });

    let exams: any = [];

    await Promise.all(
      calendar.map(async (examToPlan: any) => {
        const levelSubjectId = examToPlan.extendedProps.LevelSubjectId;
        const undividedClassIds: number[] =
          examToPlan.extendedProps.undividedClassIds ?? [];
        const classes = await Class.findAll({
          nest: true,
          where: {
            LevelId: examToPlan.extendedProps.levelId,
          },
          include: [
            {
              association: 'groups',
            },
          ],
        });

        await Promise.all(
          classes.map((cls) => {
            const classData: ClassModel & { groups: GroupModel[] } =
              cls.toJSON();
            const effectiveDivided =
              !!classData.divided &&
              !undividedClassIds.includes(classData.id) &&
              classData.groups.length > 0;

            if (!effectiveDivided)
              exams.push({
                levelSubjectId,
                startDate: examToPlan.start,
                endDate: examToPlan.end,
                duration: dayjs(examToPlan.end).diff(
                  dayjs(examToPlan.start),
                  'minutes',
                ),
                classId: classData.id,
              });
            else
              classData.groups.forEach((group) =>
                exams.push({
                  levelSubjectId,
                  startDate: examToPlan.start,
                  endDate: examToPlan.end,
                  duration: dayjs(examToPlan.end).diff(
                    dayjs(examToPlan.start),
                    'minutes',
                  ),
                  classId: classData.id,
                  groupId: group.id,
                }),
              );
          }),
        );
      }),
    );

    const created = await Exam.bulkCreate(exams);
  } catch (error) {
    console.log('err', error);
    throw new Error('لقد حدث خطأ !');
  }
};
ipcMain.on('fetch-all-exams', async function (event, query) {
  try {
    const exams = await Exam.findAll({
      nest: true,
      include: [
        { all: true },
        {
          model: LevelSubject,
          include: [{ model: Subject }],
        },
        {
          model: Class,
          include: [
            { model: Level },
            {
              association: 'teachedBy',
              through: { attributes: [] },
              include: [
                {
                  model: Prof,
                },
                {
                  model: Subject,
                },
              ],
            },
          ],
        },
        {
          association: 'observer',
          include: [{ association: 'speciality', attributes: ['name'] }],
        },
      ],
      order: [
        ['startDate', 'ASC'],
        [Class, 'name', 'ASC'],
      ],
    });
    // Grouping exams by startDate
    const groupedExamsByDate = exams.reduce((acc: any, session: any) => {
      const startDate = dayjs(session.startDate)
        .locale(arLocale)
        .format('MM/DD dddd');
      if (!acc[startDate]) {
        acc[startDate] = [];
      }
      acc[startDate].push(session);
      return acc;
    }, {});
    const examDays = Object.keys(groupedExamsByDate);
    if (query?.groupedByDate) {
      return event.sender.send('fetched-all-exams', {
        examsDays: JSON.parse(JSON.stringify(examDays, null, 2)),
        exams: JSON.parse(JSON.stringify(groupedExamsByDate, null, 2)),
      });
    } else if (query?.groupedByLevel) {
      const examsPerLevel = exams
        .sort(customRTLCompareExams)
        .reduce((acc: any, session: any) => {
          const level = `${session.Class.Level.abbrev}`;
          if (!acc[level]) {
            acc[level] = [];
          }
          acc[level].push(session);
          return acc;
        }, {});
      const examsPerLevelArray = Object.keys(examsPerLevel).map((level) => ({
        level,
        exams: examsPerLevel[level],
      }));
      return event.sender.send('fetched-all-exams', {
        examsDays: JSON.parse(JSON.stringify(examDays, null, 2)),
        exams: JSON.parse(JSON.stringify(examsPerLevelArray, null, 2)),
      });
    } else if (query?.asCalendar) {
      const calendar = { ...groupedExamsByDate };
      Object.keys(calendar).forEach((date) => {
        calendar[date] = groupExamsByLevel(calendar[date]);
      });
      return event.sender.send('fetched-all-exams', {
        calendar: JSON.parse(JSON.stringify(calendar, null, 2)),
      });
    } else {
      event.sender.send('fetched-all-exams', {
        examsDays: JSON.parse(JSON.stringify(examDays, null, 2)),
        exams: JSON.parse(JSON.stringify(exams, null, 2)),
      });
    }
  } catch (error) {
    console.log(error);
    event.sender.send('fetched-all-exams', {
      error: 'لقد حدث خطأ !',
    });
  }
});
ipcMain.on('fetch-all-backups', async function (event, query) {
  try {
    const backups = await Backup.findAll({
      nest: true,
      include: [
        { all: true },
        {
          model: Prof,
          include: [{ association: 'speciality' }],
        },
      ],
      //@ts-ignore
      where: {
        profId: {
          [Op.not]: null,
        },
      },
      order: [['startDate', 'ASC']],
    });
    // Grouping backups by startDate
    const groupedBackupsByDate = backups.reduce((acc: any, session: any) => {
      const startDate = dayjs(session.startDate)
        .locale(arLocale)
        .format('MM/DD dddd');
      if (!acc[startDate]) {
        acc[startDate] = [];
      }
      acc[startDate].push(session);
      return acc;
    }, {});

    event.sender.send('fetched-all-backups', {
      backups: JSON.parse(JSON.stringify(groupedBackupsByDate, null, 2)),
    });
  } catch (error) {
    console.log(error);
    event.sender.send('fetched-all-backups', {
      error: 'لقد حدث خطأ !',
    });
  }
});
ipcMain.on('fetch-classes-exams', async function (event, _query) {
  try {
    const data = await Class.findAll({
      nest: true,
      include: [
        {
          model: Level,
        },
        {
          association: 'groups',
        },
        {
          association: 'exams',
          include: [
            {
              model: LevelSubject,
              include: [{ model: Subject }],
            },
            {
              model: Group,
            },
            {
              association: 'observer',
            },
            {
              association: 'classroom',
            },
          ],
        },
      ],
    });
    const classes = data.map((currentClass: any) => {
      const groupedExamsByDate = currentClass.exams.reduce(
        (acc: any, session: any) => {
          const startDate = dayjs(session.startDate)
            .locale(arLocale)
            .format('MM/DD dddd');
          if (!acc[startDate]) {
            acc[startDate] = [];
          }
          acc[startDate].push(session);
          return acc;
        },
        {},
      );
      return {
        ...JSON.parse(JSON.stringify(currentClass)),
        exams: JSON.parse(JSON.stringify(groupedExamsByDate, null, 2)),
      };
    });
    event.sender.send('fetched-classes-exams', {
      data: classes.map((currentClass) =>
        JSON.parse(JSON.stringify(currentClass, null, 2)),
      ),
    });
  } catch (error) {
    event.sender.send('fetched-classes-exams', { error: 'لقد حدث خطأ!' });
    console.log('err', error);
  }
});
