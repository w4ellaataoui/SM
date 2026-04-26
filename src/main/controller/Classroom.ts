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

ipcMain.on('auto-assign-classrooms', async function (event) {
  try {
    const classrooms = await Classroom.findAll({ raw: true });
    const exams = await Exam.findAll({
      order: [['startDate', 'ASC']],
      raw: true,
    });

    // Track busy intervals per classroom, seeded with currently assigned exams
    const busy: Record<number, { start: Date; end: Date }[]> = {};
    for (const cr of classrooms) busy[cr.id] = [];
    for (const ex of exams) {
      if (ex.classroomId != null && busy[ex.classroomId]) {
        busy[ex.classroomId].push({
          start: new Date(ex.startDate),
          end: new Date(ex.endDate),
        });
      }
    }

    // Inclusive overlap (matches the manual `fetch-available-classrooms` semantics)
    const overlaps = (
      a: { start: Date; end: Date },
      b: { start: Date; end: Date },
    ) => a.start <= b.end && a.end >= b.start;

    let assigned = 0;
    let unassignable = 0;
    let skipped = 0;

    for (const ex of exams) {
      if (ex.classroomId != null) {
        skipped += 1;
        continue;
      }
      const interval = {
        start: new Date(ex.startDate),
        end: new Date(ex.endDate),
      };
      const free = classrooms.find(
        (cr) => !busy[cr.id].some((iv) => overlaps(iv, interval)),
      );
      if (free) {
        await Exam.update(
          { classroomId: free.id },
          { where: { id: ex.id } },
        );
        busy[free.id].push(interval);
        assigned += 1;
      } else {
        unassignable += 1;
      }
    }

    event.sender.send('auto-assigned-classrooms', {
      assigned,
      skipped,
      unassignable,
      total: exams.length,
    });
  } catch (error) {
    console.log('err', error);
    event.sender.send('auto-assigned-classrooms', { error: 'لقد حدث خطأ!' });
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

const classroomsNeeded = (classes: any[], undividedClassIds: number[] = []) =>
  classes.reduce((acc, c) => {
    const effectiveDivided =
      c.divided && !undividedClassIds.includes(c.id);
    return acc + (effectiveDivided ? 2 : 1);
  }, 0);

const computeAvailability = async (calendarEvents: any[], exam: any) => {
  const classroomsCount = await Classroom.count();
  const examClasses = await Class.findAll({
    where: {
      LevelId: exam.extendedProps.levelId,
    },
  });
  const requiredAvailableClassrooms = classroomsNeeded(
    examClasses,
    exam.extendedProps.undividedClassIds ?? [],
  );

  const occupiedForEvents = async (events: any[]) =>
    (
      await Promise.all(
        events.map(async (ev: any) => {
          const classes = await Class.findAll({
            where: { LevelId: ev.extendedProps.levelId },
          });
          return classroomsNeeded(
            classes,
            ev.extendedProps.undividedClassIds ?? [],
          );
        }),
      )
    ).reduce((acc, n) => acc + n, 0);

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
  const alreadyOccupiedClassrooms = await occupiedForEvents(alreadyStartedExams);

  if (
    classroomsCount - alreadyOccupiedClassrooms <
    requiredAvailableClassrooms
  ) {
    return false;
  }
  const overlappingAfterExamStarts = getOverlappingAfterExamTarget(
    calendarEvents,
    exam,
  );
  const occupiedClassroomsAfterExamStarts = await occupiedForEvents(
    overlappingAfterExamStarts,
  );
  return (
    classroomsCount - occupiedClassroomsAfterExamStarts >=
    requiredAvailableClassrooms
  );
};

ipcMain.on(
  'fetch-availability',
  async function (event, calendarEvents, exam, isUpdate) {
    try {
      const isAvailabilityEnough = await computeAvailability(
        calendarEvents,
        exam,
      );
      event.sender.send('fetched-availability', {
        isAvailabilityEnough,
        levelSubjectId: exam.extendedProps.LevelSubjectId,
        isUpdate,
      });
    } catch (error) {
      event.sender.send('fetched-availability', { error: 'لقد حدث خطأ!' });
      console.log(error);
    }
  },
);

ipcMain.on(
  'check-overrides-availability',
  async function (event, calendarEvents, proposedExam) {
    try {
      // Substitute the proposed event into calendarEvents by LevelSubjectId
      // so overlap math uses the proposed undividedClassIds, not the committed ones.
      const substituted = calendarEvents.map((e: any) =>
        e.extendedProps.LevelSubjectId ===
        proposedExam.extendedProps.LevelSubjectId
          ? proposedExam
          : e,
      );
      const isAvailabilityEnough = await computeAvailability(
        substituted,
        proposedExam,
      );
      event.sender.send('checked-overrides-availability', {
        isAvailabilityEnough,
        levelSubjectId: proposedExam.extendedProps.LevelSubjectId,
      });
    } catch (error) {
      event.sender.send('checked-overrides-availability', {
        error: 'لقد حدث خطأ!',
      });
      console.log(error);
    }
  },
);
