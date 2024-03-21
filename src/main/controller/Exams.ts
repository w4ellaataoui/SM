import { ipcMain } from 'electron';
import { store } from '../store';
import { Class, ClassModel, Exam, GroupModel } from '../models';
import dayjs from 'dayjs';
ipcMain.on('generate-exams', async function (event, query) {
  try {
    //todo show dialog if there are assigned exams /backups to inform the user
    //that all programming will be lost
    store.set('calendar', query.calendar);
    store.set('trimester', query.trimester);

    await generateExams(query.calendar);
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
    event.sender.send('removed-calendar', {});
  } catch (error) {
    event.sender.send('removed-calendar', {
      error: 'لقد حدث خطأ !',
    });
  }
});
export const generateExams = async (calendar: any) => {
  try {
    await Exam.destroy({ where: {} });
    let exams: any = [];

    await Promise.all(
      calendar.map(async (examToPlan: any) => {
        const levelSubjectId = examToPlan.extendedProps.LevelSubjectId;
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

            if (!classData.divided)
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
