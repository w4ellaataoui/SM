import dayjs from 'dayjs';
import { ipcMain } from 'electron';
import { Op } from 'sequelize';
import { Class, Exam } from '../models';
import { Classroom } from '../models/Classroom';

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
ipcMain.on('fetch-classrooms-count', async function (event, _query) {
  try {
    const count = await Classroom.count();
    event.sender.send('fetched-classrooms-count', count);
  } catch (error) {
    event.sender.send('fetched-classrooms-count', { error: 'لقد حدث خطأ!' });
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

function getOverlappingAfterExamTarget(events: any[], targetEvent: any) {
  return events.filter(
    (event) =>
      new Date(event.start) > new Date(targetEvent.start) &&
      new Date(event.start) <= new Date(targetEvent.end),
  );
}

function getOverlappingEventsWithTarget(
  events: any[],
  targetEvent: any,
): any[] {
  return events.filter(
    (event) =>
      new Date(event.start) <= new Date(targetEvent.end) &&
      new Date(event.end) >= new Date(targetEvent.start),
  );
}
const getExamsStartedBeforeEvent = (events: any[], targetEvent: any): any[] => {
  return events.filter(
    (event) =>
      new Date(event.start) <= new Date(targetEvent.start) &&
      new Date(targetEvent.start) <= new Date(event.end),
  );
};
ipcMain.on(
  'fetch-availability',
  async function (event, calendarEvents, exam, isUpdate) {
    try {
      const classroomsCount = await Classroom.count();
      const examClasses = await Class.findAll({
        where: {
          LevelId: exam.extendedProps.levelId,
        },
      });
      const requiredAvailableClassrooms = examClasses.reduce((acc, c) => {
        return acc + (c.divided ? 2 : 1);
      }, 0);
      const overlappingWithExam = getOverlappingEventsWithTarget(
        calendarEvents.filter(
          (e: any) =>
            e.extendedProps.LevelSubjectId !==
              exam.extendedProps.LevelSubjectId &&
            dayjs(e.start).isSame(dayjs(exam.start), 'day'),
        ),
        exam,
      );
      const alreadyStartedExams = getExamsStartedBeforeEvent(
        overlappingWithExam,
        exam,
      );
      const alreadyOccupiedClassrooms = (
        await Promise.all(
          alreadyStartedExams.map(async (event: any) => {
            // Get total concerned classes for the event
            const classes = await Class.findAll({
              where: {
                LevelId: event.extendedProps.levelId,
              },
            });
            const classrooms = classes.reduce((acc, c) => {
              return acc + (c.divided ? 2 : 1);
            }, 0);
            return classrooms;
          }),
        )
      ).reduce((acc, classrooms) => acc + classrooms, 0);
      if (
        classroomsCount - alreadyOccupiedClassrooms <
        requiredAvailableClassrooms
      ) {
        return event.sender.send('fetched-availability', {
          isAvailabilityEnough: false,
          levelSubjectId: exam.extendedProps.LevelSubjectId,
          isUpdate,
        });
      }
      const overlappingAfterExamStarts = getOverlappingAfterExamTarget(
        calendarEvents,
        exam,
      );
      const occupiedClassroomsAfterExamStarts = (
        await Promise.all(
          overlappingAfterExamStarts.map(async (event: any) => {
            // Get total concerned classes for the event
            const classes = await Class.findAll({
              where: {
                LevelId: event.extendedProps.levelId,
              },
            });
            const classrooms = classes.reduce((acc, c) => {
              return acc + (c.divided ? 2 : 1);
            }, 0);
            return classrooms;
          }),
        )
      ).reduce((acc, classrooms) => acc + classrooms, 0);

      event.sender.send('fetched-availability', {
        isAvailabilityEnough:
          classroomsCount - occupiedClassroomsAfterExamStarts >=
          requiredAvailableClassrooms,
        levelSubjectId: exam.extendedProps.LevelSubjectId,
        isUpdate,
      });
    } catch (error) {
      event.sender.send('fetched-availability', { error: 'لقد حدث خطأ!' });
      console.log(error);
    }
  },
);
