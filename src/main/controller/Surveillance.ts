import { MessageBoxOptions, dialog, ipcMain } from 'electron';
import {
  Backup,
  Class,
  Exam,
  Group,
  LevelSubject,
  Prof,
  Subject,
} from '../models';
import sequelize from 'sequelize';
import { store } from '../store';
import { mainWindow } from '../main';
import dayjs from 'dayjs';
import { Op } from 'sequelize';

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
            Math.floor(
              (sessionGroup.toJSON().examCount * query.backupPercentage) / 100,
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
                } حصص \u2190 حصص الاحتياط : ${Math.floor(
                  (sessionGroup.toJSON().examCount * query.backupPercentage) /
                    100,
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
          include: [{ model: Subject }],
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
        const startDate = dayjs(session.startDate).format('MM/DD');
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
) => {
  const filteredSessions = allSessions.filter((session) =>
    assignedSessions.every(
      (as) =>
        dayjs(session.endDate).isBefore(dayjs(as.startDate)) ||
        dayjs(as.endDate).isBefore(dayjs(session.endDate)),
    ),
  );
  return filteredSessions;
  //filter out duplicate backups
  // return filteredSessions.reduce((acc, curr) => {
  //   const isDuplicate = acc.some(
  //     (session: any) =>
  //       !session.levelSubjectId &&
  //       session.startDate === curr.startDate &&
  //       session.endDate === curr.endDate,
  //   );
  //   if (!isDuplicate) {
  //     acc.push(curr);
  //   }
  //   return acc;
  // }, []);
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
