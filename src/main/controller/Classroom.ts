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

function getOverlappingExams(events: any[]) {
  const overlappingExams: any[] = [];

  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      const eventA = events[i];
      const eventB = events[j];

      // Check if events overlap
      if (
        (new Date(eventA.start) < new Date(eventB.end) &&
          new Date(eventA.end) > new Date(eventB.start)) ||
        (new Date(eventB.start) < new Date(eventA.end) &&
          new Date(eventB.end) > new Date(eventA.start))
      ) {
        overlappingExams.push(eventA);
        overlappingExams.push(eventB);
      }
    }
  }

  // Remove duplicates if any
  return [...new Set(overlappingExams)];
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

ipcMain.on(
  'fetch-availability',
  async function (event, calendarEvents, exam, isUpdate) {
    try {
      const classroomsCount = await Classroom.count();
      const overlappingWithExam = getOverlappingEventsWithTarget(
        calendarEvents.filter(
          (e: any) =>
            e.extendedProps.LevelSubjectId !==
              exam.extendedProps.LevelSubjectId &&
            dayjs(e.start).isSame(dayjs(exam.start), 'day'),
        ),
        exam,
      );
      const overlappingWithEachOther = getOverlappingExams(overlappingWithExam);
      let classroomsOccupancy: number[] = [];
      let maxOverlappingOccupancy: number = 0;
      if (overlappingWithEachOther.length) {
        classroomsOccupancy = await Promise.all(
          overlappingWithEachOther.map(async (event: any) => {
            // Get total concerned classes for the event
            const classes = await Class.findAll({
              where: {
                LevelId: event.extendedProps.levelId,
              },
            });

            // Calculate the number of classrooms needed for this event
            const classrooms = classes.reduce((acc, c) => {
              return acc + (c.divided ? 2 : 1);
            }, 0);

            return classrooms;
          }),
        );
      } else {
        const allOverlappingOccupancy = await Promise.all(
          overlappingWithExam.map(async (event: any) => {
            // Get total concerned classes for the event
            const classes = await Class.findAll({
              where: {
                LevelId: event.extendedProps.levelId,
              },
            });

            // Calculate the number of classrooms needed for this event
            const classrooms = classes.reduce((acc, c) => {
              return acc + (c.divided ? 2 : 1);
            }, 0);

            return classrooms;
          }),
        );
        maxOverlappingOccupancy = allOverlappingOccupancy?.length
          ? Math.max(...allOverlappingOccupancy)
          : 0;
      }
      // Sum up the occupied classrooms
      const totalOccupiedClassrooms = overlappingWithEachOther.length
        ? classroomsOccupancy.reduce((acc, classrooms) => acc + classrooms, 0)
        : maxOverlappingOccupancy;

      const availableClassrooms = classroomsCount - totalOccupiedClassrooms;
      //calculate required classrooms for the new event
      const classes = await Class.findAll({
        where: {
          LevelId: exam.extendedProps.levelId,
        },
      });
      const requiredAvailableClassrooms = classes.reduce((acc, c) => {
        return acc + (c.divided ? 2 : 1);
      }, 0);

      event.sender.send('fetched-availability', {
        isAvailabilityEnough:
          requiredAvailableClassrooms <= availableClassrooms,
        requiredClassrooms: requiredAvailableClassrooms,
        availableClassrooms,
        levelSubjectId: exam.extendedProps.LevelSubjectId,
        isUpdate,
      });
    } catch (error) {
      event.sender.send('fetched-availability', { error: 'لقد حدث خطأ!' });
      console.log(error);
    }
  },
);
