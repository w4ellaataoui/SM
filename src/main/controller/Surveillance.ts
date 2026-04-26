import dayjs from 'dayjs';
import { MessageBoxOptions, dialog, ipcMain } from 'electron';
import sequelize from 'sequelize';
import { Op } from 'sequelize';
import { mainWindow } from '../main';
import {
  Backup,
  Class,
  Exam,
  Group,
  Level,
  LevelSubject,
  Prof,
  Subject,
} from '../models';
import { store } from '../store';
const arLocale = require('dayjs/locale/ar');

ipcMain.on('generate-backups', async function (event, query) {
  const storedbackupPercentage = store.get('backupPercentage');
  let backupsToCreate: any[] = [];
  const createBackups = async () => {
    try {
      const data = await Exam.findAll({
        attributes: [
          'id',
          'startDate',
          'endDate',
          [sequelize.fn('COUNT', sequelize.col('id')), 'examCount'], // Count the number of exams in each group
        ],
        group: 'startDate',
        nest: true,
        order: [['startDate', 'ASC']],
      });
      data.forEach((sessionGroup: any) => {
        backupsToCreate.push(
          ...Array(
            Math.max(
              1,
              Math.floor(
                (sessionGroup.toJSON().examCount * query.backupPercentage) /
                  100,
              ),
            ),
          ).fill({
            startDate: sessionGroup.startDate,
            endDate: sessionGroup.endDate,
          }),
        );
      });
      const options: MessageBoxOptions = {
        type: 'question',
        buttons: ['موافق', 'رجوع'],
        defaultId: 0,
        title: 'تأكيد',
        message: 'التثبت من البيانات',
        detail: `الرجاء التثبت من عدد حصص المراقبة التي سيتم اضافتها:\n
            ${data
              .map(
                (sessionGroup: any) => `${dayjs
                  .utc(sessionGroup.startDate)
                  .format('يوم MM/DD الساعة: HH:mm')} : ${
                  sessionGroup.toJSON().examCount
                } حصص \u2190 حصص الاحتياط : ${Math.max(
                  1,
                  Math.floor(
                    (sessionGroup.toJSON().examCount * query.backupPercentage) /
                      100,
                  ),
                )}     
        
            `,
              )
              .join('')}
        `,
      };

      dialog.showMessageBox(mainWindow!, options).then(async (response) => {
        if (response.response === 0) {
          //delete all backups
          await Backup.destroy({
            where: {},
          });
          //create backups
          const created = await Backup.bulkCreate(backupsToCreate);
          store.set('backupPercentage', query.backupPercentage);
          event.sender.send('generated-backups', {
            status: true,
          });
        } else {
          // User clicked No or closed the dialog
          return;
        }
      });
    } catch (error) {
      throw new Error();
    }
  };
  try {
    const assignedBackups: any = await Backup.findAll({
      //@ts-ignore
      where: {
        profId: {
          [Op.not]: null,
        },
      },
    });
    if (storedbackupPercentage && !!assignedBackups.length) {
      const res = await dialog.showMessageBox(mainWindow!, {
        type: 'question',
        buttons: ['واصل', 'رجوع'],
        defaultId: 0,
        title: 'إحذر!',
        message: 'هل أنت متأكد؟',
        detail:
          ' إن قررت المواصلة ستفقد برمجة حصص الإحتياط الموجودة! إذا لا ترغب في هذا، يمكنك إضافة حصص إحتياط يدوياً عبر الواجهة',
      });
      if (res.response === 0) {
        await createBackups();
      }
    } else {
      await createBackups();
    }
  } catch (error) {
    event.sender.send('generated-backups', { error: 'لقد حدث خطأ!' });
    console.log('err', error);
  }
});
ipcMain.on('fetch-possible-sessions', async function (event, query) {
  if (!query.profId) return;
  try {
    //get all exams
    const exams = await Exam.findAll({
      attributes: [
        'id',
        'startDate',
        'endDate',
        'duration',
        'levelSubjectId',
        'classId',
        'groupId',
        'observerId',
      ],
      raw: true, // Return raw data instead of Sequelize instances
      nest: true,
      //@ts-ignore
      where: {
        observerId: null,
      },
      include: [
        { model: Class },
        {
          model: Group,
        },
        {
          model: LevelSubject,
          include: [{ model: Subject }, { model: Level, attributes: ['name'] }],
        },
      ],
      order: [['startDate', 'ASC']],
    });
    //get all backups
    const backups = await Backup.findAll({
      raw: true, // Return raw data instead of Sequelize instances
      nest: true,
      //@ts-ignore
      where: {
        profId: null,
      },
    });
    const prof = await Prof.findByPk(query.profId, {
      rejectOnEmpty: true,
      nest: true,
      include: [
        {
          association: 'surveillance',
          attributes: ['startDate', 'endDate', 'levelSubjectId', 'id'],
          include: [
            { model: Class },
            {
              model: Group,
            },
            {
              model: LevelSubject,
              include: [{ model: Subject }],
            },
          ],
        },
        {
          association: 'backups',
          attributes: ['startDate', 'endDate', 'id'],
        },
      ],
    });
    const allSessions = [...exams, ...backups];
    const profsAssignedSessions = [
      ...(prof.get('surveillance') as []),
      ...(prof.get('backups') as []),
    ].map((session: any) => ({
      ...session.toJSON(),
      isBackup: !session.levelSubjectId,
    }));
    const assignableSessions = getProfAssignableSessions(
      allSessions,
      profsAssignedSessions,
    );
    const cleanedAssignableSessions = assignableSessions.map((session: any) => {
      if (session.Group?.id === null) {
        delete session.Group;
      }
      if (!session.levelSubjectId) session['isBackup'] = true;
      return session;
    });
    // Grouping exams by startDate
    const groupedSessions = cleanedAssignableSessions.reduce(
      (acc: any, session: any) => {
        const startDate = dayjs(session.startDate)
          .locale(arLocale)
          .format('dddd MM/DD');
        if (!acc[startDate]) {
          acc[startDate] = [];
        }
        acc[startDate].push(session);
        return acc;
      },
      {},
    );
    event.sender.send('fetched-possible-sessions', {
      possibleSessions: groupedSessions,
      profsAssignedSessions,
      totalUnassignedExams: exams.length,
      totalUnassignedBackups: backups.length,
    });
  } catch (error) {
    console.error('Error:', error);
    event.sender.send('fetched-possible-sessions', { error: 'لقد حدث خطأ!' });
  }
});
const getProfAssignableSessions = (
  allSessions: Array<any>,
  assignedSessions: Array<any>,
): Array<any> => {
  const filteredSessions = allSessions.filter((session) =>
    assignedSessions.every(
      (as) =>
        dayjs(session.endDate).isBefore(dayjs(as.startDate)) ||
        dayjs(session.startDate).isAfter(dayjs(as.endDate)),
    ),
  );
  return filteredSessions;
};
ipcMain.on('assign-session', async function (event, query) {
  try {
    if (query.isBackup) {
      const backupToUpdate = await Backup.findByPk(query.sessionId, {
        rejectOnEmpty: true,
      });
      backupToUpdate.set('profId', query.profId);
      await backupToUpdate.save();
    } else {
      const examToUpdate = await Exam.findByPk(query.sessionId, {
        rejectOnEmpty: true,
      });
      examToUpdate.set('observerId', query.profId);
      await examToUpdate.save();
    }
    event.sender.send('assigned-session', { success: true });
  } catch (error) {
    console.log(error);
    event.sender.send('assigned-session', { error: 'لقد حدث خطأ!' });
  }
});
ipcMain.on('unassign-session', async function (event, query) {
  try {
    if (query.isBackup) {
      const backupToUpdate = await Backup.findByPk(query.sessionId, {
        rejectOnEmpty: true,
      });
      //@ts-ignore
      backupToUpdate.set('profId', null);
      await backupToUpdate.save();
    } else {
      const examToUpdate = await Exam.findByPk(query.sessionId, {
        rejectOnEmpty: true,
      });
      //@ts-ignore
      examToUpdate.set('observerId', null);
      await examToUpdate.save();
    }
    event.sender.send('unassigned-session', {
      sessionId: query.sessionId,
      startDate: query.startDate,
      endDate: query.endDate,
      isBackup: query.isBackup,
    });
  } catch (error) {
    console.log(error);
    event.sender.send('assigned-session', { error: 'لقد حدث خطأ!' });
  }
});
ipcMain.on('unassign-prof-sessions', async function (event, query) {
  try {
    await Backup.update(
      {
        //@ts-ignore
        profId: null,
      },
      {
        where: {
          profId: query.profId,
        },
      },
    );
    await Exam.update(
      {
        //@ts-ignore
        observerId: null,
      },
      {
        where: {
          observerId: query.profId,
        },
      },
    );
    event.sender.send('unassigned-prof-sessions', {});
  } catch (error) {
    console.log(error);
    event.sender.send('unassigned-prof-sessions', { error: 'لقد حدث خطأ!' });
  }
});
ipcMain.on('create-backup-session', async function (event, data) {
  try {
    const backup = await Backup.create(data.backup);
    await backup.save();
    event.sender.send('created-backup-session', backup.toJSON());
  } catch (error) {
    event.sender.send('created-backup-session', { error: 'لقد حدث خطأ!' });
  }
});
ipcMain.on('fetch-averages', async function (event, data) {
  try {
    const exams = await Exam.findAll({
      raw: true,
    });
    const backups = await Backup.findAll({
      raw: true,
    });
    const profCount = await Prof.count();
    const totalExamsDuration =
      exams.reduce((acc, exam) => acc + exam.duration, 0) / 60;
    const totalBackupsDuration = backups.reduce(
      (acc, backup) =>
        acc + dayjs(backup.endDate).diff(dayjs(backup.startDate), 'hour', true),
      0,
    );
    const averageWork = totalExamsDuration / profCount;
    const averageBackups = totalBackupsDuration / profCount;

    event.sender.send('fetched-averages', {
      averageWork:
        averageWork % 0.5 === 0 ? averageWork : Math.round(averageWork),
      averageBackups:
        averageBackups % 0.5 === 0
          ? averageBackups
          : Math.round(averageBackups),
    });
  } catch (error) {
    event.sender.send('fetched-averages', { error: 'لقد حدث خطأ!' });
  }
});
ipcMain.on('unassign-all-sessions', async function (event, query) {
  try {
    await Backup.update(
      {
        //@ts-ignore
        profId: null,
      },
      {
        where: {},
      },
    );
    await Exam.update(
      {
        //@ts-ignore
        observerId: null,
      },
      {
        where: {},
      },
    );
    event.sender.send('unassigned-all-sessions', {});
  } catch (error) {
    console.log(error);
    event.sender.send('unassigned-all-sessions', { error: 'لقد حدث خطأ!' });
  }
});

ipcMain.on('auto-distribute-sessions', async function (event, params) {
  try {
    const {
      minSessionsPerProf,
      maxSessionsPerProf,
      maxSessionsPerDay,
      preferredDaysSpread,
      preventSpecialityConflict,
    } = params;

    // Get all unassigned sessions
    const unassignedExams = await Exam.findAll({
      attributes: [
        'id',
        'startDate',
        'endDate',
        'duration',
        'levelSubjectId',
        'classId',
        'groupId',
      ],
      raw: true,
      nest: true,
      //@ts-ignore
      where: {
        observerId: null,
      },
      include: [
        { model: Class },
        { model: Group },
        {
          model: LevelSubject,
          include: [{ model: Subject }, { model: Level }],
        },
      ],
      order: [['startDate', 'ASC']],
    });

    const unassignedBackups = await Backup.findAll({
      raw: true,
      nest: true,
      //@ts-ignore
      where: {
        profId: null,
      },
    });

    // Get all professors
    const profs = await Prof.findAll({
      attributes: ['id', 'name', 'specialityId'],
      raw: true,
      include: [
        {
          association: 'surveillance',
          attributes: ['startDate', 'endDate', 'levelSubjectId'],
          required: false,
        },
        {
          association: 'backups',
          attributes: ['startDate', 'endDate'],
          required: false,
        },
      ],
    });

    if (!profs.length) {
      event.sender.send('auto-distributed-sessions', {
        error: 'لا توجد أساتذة للتوزيع',
      });
      return;
    }

    const unassignedSessions = [
      ...unassignedExams.map((e: any) => ({ ...e, isBackup: false })),
      ...unassignedBackups.map((b: any) => ({ ...b, isBackup: true })),
    ];

    if (!unassignedSessions.length) {
      event.sender.send('auto-distributed-sessions', {
        assignedCount: 0,
      });
      return;
    }

    // Track assignments for each professor
    interface ProfTracker {
      profId: number;
      specialityId: number;
      totalSessions: number;
      totalHours: number;
      sessionsPerDay: { [key: string]: number };
      daysWorked: Set<string>;
      assignedSessions: any[];
    }

    const profTrackers: Map<number, ProfTracker> = new Map();
    profs.forEach((prof: any) => {
      const surveillance = prof.surveillance || [];
      const backups = prof.backups || [];
      const allAssigned = [...surveillance, ...backups];

      const tracker: ProfTracker = {
        profId: prof.id,
        specialityId: prof.specialityId,
        totalSessions: allAssigned.length,
        totalHours: allAssigned.reduce((acc: number, session: any) => {
          const duration = dayjs(session.endDate).diff(
            dayjs(session.startDate),
            'hour',
            true,
          );
          return acc + duration;
        }, 0),
        sessionsPerDay: {},
        daysWorked: new Set(),
        assignedSessions: allAssigned,
      };

      // Count sessions and days
      allAssigned.forEach((session: any) => {
        const date = dayjs(session.startDate).format('YYYY-MM-DD');
        tracker.sessionsPerDay[date] = (tracker.sessionsPerDay[date] || 0) + 1;
        tracker.daysWorked.add(date);
      });

      profTrackers.set(prof.id, tracker);
    });

    let assignedCount = 0;

    // Sort sessions by start date to maintain order
    const sortedSessions = [...unassignedSessions].sort((a, b) =>
      dayjs(a.startDate).isBefore(dayjs(b.startDate)) ? -1 : 1,
    );

    // Assign each session
    for (const session of sortedSessions) {
      const sessionDate = dayjs(session.startDate).format('YYYY-MM-DD');

      // Find eligible professors
      const eligibleProfs = Array.from(profTrackers.values()).filter((prof) => {
        // Check max sessions
        if (prof.totalSessions >= maxSessionsPerProf) {
          return false;
        }

        // Check max sessions per day
        const sessionsToday = prof.sessionsPerDay[sessionDate] || 0;
        if (sessionsToday >= maxSessionsPerDay) {
          return false;
        }

        // Check speciality conflict
        if (
          !session.isBackup &&
          preventSpecialityConflict &&
          session.LevelSubject?.Subject?.name
        ) {
          // Check if professor specializes in this subject
          // Note: This assumes a relationship between speciality and subject
          // You may need to adjust this based on your data model
        }

        // Check for time conflicts
        const hasConflict = prof.assignedSessions.some((assigned: any) => {
          const assignedStart = dayjs(assigned.startDate);
          const assignedEnd = dayjs(assigned.endDate);
          const sessionStart = dayjs(session.startDate);
          const sessionEnd = dayjs(session.endDate);

          return !(
            sessionEnd.isBefore(assignedStart) ||
            sessionStart.isAfter(assignedEnd)
          );
        });

        if (hasConflict) {
          return false;
        }

        return true;
      });

      if (!eligibleProfs.length) {
        continue; // Skip this session if no eligible professors
      }

      // Compute a "spread fit" score for assigning this session to a prof.
      // Lower score = better fit for the requested preferredDaysSpread target.
      // - If the prof hasn't reached preferredDaysSpread distinct days yet,
      //   we prefer assigning on a NEW day (extends spread toward target).
      // - If the prof has already reached/exceeded preferredDaysSpread days,
      //   we prefer assigning on a day they ALREADY work (avoid expanding).
      const spreadFitScore = (prof: ProfTracker) => {
        if (!preferredDaysSpread || preferredDaysSpread <= 0) return 0;
        const worksThisDay = (prof.sessionsPerDay[sessionDate] || 0) > 0;
        const belowTarget = prof.daysWorked.size < preferredDaysSpread;
        if (belowTarget) {
          return worksThisDay ? 1 : 0;
        }
        return worksThisDay ? 0 : 2;
      };

      // Sort eligible professors by (in order of priority):
      // 1. Profs still below minSessionsPerProf (soft floor — fill them first)
      // 2. Best fit with preferredDaysSpread target
      // 3. Fewest total sessions (balance workload)
      // 4. Fewest distinct days worked (tie-break toward spreading)
      const selectedProf = eligibleProfs.sort((a, b) => {
        const aBelowMin =
          minSessionsPerProf && a.totalSessions < minSessionsPerProf ? 0 : 1;
        const bBelowMin =
          minSessionsPerProf && b.totalSessions < minSessionsPerProf ? 0 : 1;
        if (aBelowMin !== bBelowMin) return aBelowMin - bBelowMin;

        const spreadDiff = spreadFitScore(a) - spreadFitScore(b);
        if (spreadDiff !== 0) return spreadDiff;

        if (a.totalSessions !== b.totalSessions) {
          return a.totalSessions - b.totalSessions;
        }

        return a.daysWorked.size - b.daysWorked.size;
      })[0];

      // Assign the session
      if (session.isBackup) {
        await Backup.update(
          {
            //@ts-ignore
            profId: selectedProf.profId,
          },
          {
            //@ts-ignore
            where: { id: session.id },
          },
        );
      } else {
        await Exam.update(
          {
            //@ts-ignore
            observerId: selectedProf.profId,
          },
          {
            //@ts-ignore
            where: { id: session.id },
          },
        );
      }

      // Update tracker
      selectedProf.totalSessions += 1;
      selectedProf.sessionsPerDay[sessionDate] =
        (selectedProf.sessionsPerDay[sessionDate] || 0) + 1;
      selectedProf.daysWorked.add(sessionDate);
      selectedProf.assignedSessions.push(session);

      const sessionDuration = session.duration
        ? session.duration / 60
        : dayjs(session.endDate).diff(dayjs(session.startDate), 'hour', true);
      selectedProf.totalHours += sessionDuration;

      assignedCount++;
    }

    event.sender.send('auto-distributed-sessions', {
      assignedCount,
    });
  } catch (error) {
    console.error('Error in auto-distribute:', error);
    event.sender.send('auto-distributed-sessions', {
      error: 'لقد حدث خطأ أثناء التوزيع الآلي!',
    });
  }
});
