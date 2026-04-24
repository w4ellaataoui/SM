import dayjs from 'dayjs';
import { MessageBoxOptions, dialog, ipcMain } from 'electron';
import { Op } from 'sequelize';
import { sequelize } from '../db';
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
    const summary = await generateExams(query.calendar, query.trimester, {
      confirm: true,
    });
    if (summary === null) {
      // user cancelled the confirmation dialog
      event.sender.send('generated-exams', { cancelled: true });
      return;
    }
    if (query.examsRange?.[0])
      store.set('exams-range', [query.examsRange[0], query.examsRange[1]]);
    event.sender.send('generated-exams', { summary });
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
// Compose a stable slot key for an exam row (identity across regenerations).
const slotKey = (e: {
  levelSubjectId: any;
  classId: any;
  groupId?: any;
}) => `${e.levelSubjectId}:${e.classId}:${e.groupId ?? 'whole'}`;

const toIso = (d: any): string | null => (d ? new Date(d).toISOString() : null);

// Prefix each detail line with RLM to force right-to-left paragraph
// direction in Electron's native dialog, so the bullet sits on the right
// and Latin digits flow naturally within the Arabic sentence.
const RLM = '\u200F';

// Arabic pluralization helper for dialog messages.
// Returns [noun, adjective] pair with proper grammatical number.
const pluralAr = (
  n: number,
  singular: string,
  dual: string,
  plural: string,
  adjSingular?: string,
  adjDual?: string,
  adjPlural?: string,
) => {
  if (n === 0) return [plural, adjPlural || adjSingular || ''];
  if (n === 1) return [singular, adjSingular || ''];
  if (n === 2) return [dual, adjDual || adjSingular || ''];
  // 3-10: plural noun, plural adjective; 11+: singular noun, singular adjective
  return [plural, adjPlural || adjSingular || ''];
};

export type GenerateExamsSummary = {
  exams: {
    created: number;
    timeUpdated: number;
    deleted: number;
    unchanged: number;
    assignmentsPreservedOnUpdate: number;
    assignmentsLostOnDelete: number;
  };
  backups: {
    created: number;
    shifted: number;
    deleted: number;
    assignmentsPreservedOnShift: number;
    assignmentsLostOnDelete: number;
  };
};

export const generateExams = async (
  calendar: any,
  trimester: number,
  opts: { confirm?: boolean } = {},
): Promise<GenerateExamsSummary | null> => {
  try {
    // 1. Build desired exam rows from the calendar.
    const desired: any[] = [];
    await Promise.all(
      calendar.map(async (examToPlan: any) => {
        const levelSubjectId = examToPlan.extendedProps.LevelSubjectId;
        const undividedClassIds: number[] =
          examToPlan.extendedProps.undividedClassIds ?? [];
        const classes = await Class.findAll({
          nest: true,
          where: { LevelId: examToPlan.extendedProps.levelId },
          include: [{ association: 'groups' }],
        });
        classes.forEach((cls) => {
          const classData: ClassModel & { groups: GroupModel[] } = cls.toJSON();
          const effectiveDivided =
            !!classData.divided &&
            !undividedClassIds.includes(classData.id) &&
            classData.groups.length > 0;
          const base = {
            levelSubjectId,
            startDate: examToPlan.start,
            endDate: examToPlan.end,
            duration: dayjs(examToPlan.end).diff(
              dayjs(examToPlan.start),
              'minutes',
            ),
            classId: classData.id,
          };
          if (!effectiveDivided) {
            desired.push({ ...base, groupId: null });
          } else {
            classData.groups.forEach((g) =>
              desired.push({ ...base, groupId: g.id }),
            );
          }
        });
      }),
    );

    // 2. Fetch existing exams + backups.
    const existing: any[] = await Exam.findAll({ raw: true });
    const existingBackups: any[] = await Backup.findAll({ raw: true });

    const existingByKey = new Map<string, any>();
    existing.forEach((e) => existingByKey.set(slotKey(e), e));
    const desiredByKey = new Map<string, any>();
    desired.forEach((e) => desiredByKey.set(slotKey(e), e));

    // 3. Exam diff.
    const examsToInsert: any[] = [];
    const examsToUpdate: {
      id: number;
      startDate: string;
      endDate: string;
      duration: number;
    }[] = [];
    const examsToDelete: number[] = [];
    let unchanged = 0;
    let assignmentsPreservedOnUpdate = 0;
    let assignmentsLostOnDelete = 0;

    for (const [k, d] of desiredByKey) {
      const old = existingByKey.get(k);
      if (!old) {
        examsToInsert.push(d);
      } else {
        const timeChanged =
          toIso(old.startDate) !== toIso(d.startDate) ||
          toIso(old.endDate) !== toIso(d.endDate);
        if (timeChanged) {
          examsToUpdate.push({
            id: old.id,
            startDate: d.startDate,
            endDate: d.endDate,
            duration: d.duration,
          });
          if (old.observerId || old.classroomId)
            assignmentsPreservedOnUpdate++;
        } else {
          unchanged++;
        }
      }
    }
    for (const [k, old] of existingByKey) {
      if (!desiredByKey.has(k)) {
        examsToDelete.push(old.id);
        if (old.observerId || old.classroomId) assignmentsLostOnDelete++;
      }
    }

    // 4. Backup reconciliation at session (startDate) granularity.
    // Build mapping oldStartDate -> newStartDate from exams that exist in both.
    const oldStartToNewStart = new Map<string, string>();
    for (const [k, d] of desiredByKey) {
      const old = existingByKey.get(k);
      if (old) {
        const os = toIso(old.startDate)!;
        const ns = toIso(d.startDate)!;
        if (!oldStartToNewStart.has(os)) oldStartToNewStart.set(os, ns);
      }
    }

    // Desired session info: startDate -> { endDate, examCount }.
    const newSessionInfo = new Map<
      string,
      { endDate: string; count: number }
    >();
    for (const d of desired) {
      const s = toIso(d.startDate)!;
      const info = newSessionInfo.get(s);
      if (info) info.count++;
      else newSessionInfo.set(s, { endDate: d.endDate, count: 1 });
    }

    // Index existing backups by startDate.
    const backupsByStart = new Map<string, any[]>();
    existingBackups.forEach((b) => {
      const s = toIso(b.startDate)!;
      if (!backupsByStart.has(s)) backupsByStart.set(s, []);
      backupsByStart.get(s)!.push(b);
    });

    const backupsToUpdate: {
      id: number;
      startDate: string;
      endDate: string;
    }[] = [];
    const backupsToDelete: number[] = [];
    const backupsToInsert: { startDate: string; endDate: string }[] = [];
    let backupAssignmentsPreservedOnShift = 0;
    let backupAssignmentsLostOnDelete = 0;
    const newStartsWithExistingBackups = new Set<string>();

    for (const [oldStart, backups] of backupsByStart) {
      const newStart = oldStartToNewStart.get(oldStart);
      if (!newStart) {
        backups.forEach((b) => {
          backupsToDelete.push(b.id);
          if (b.profId) backupAssignmentsLostOnDelete++;
        });
      } else {
        newStartsWithExistingBackups.add(newStart);
        if (newStart !== oldStart) {
          const newEnd = newSessionInfo.get(newStart)?.endDate;
          if (newEnd) {
            backups.forEach((b) => {
              backupsToUpdate.push({
                id: b.id,
                startDate: newStart,
                endDate: newEnd,
              });
              if (b.profId) backupAssignmentsPreservedOnShift++;
            });
          }
        }
      }
    }

    // Auto-create backups for brand-new sessions if a backupPercentage is stored.
    const backupPercentage = store.get('backupPercentage') as
      | number
      | undefined;
    if (backupPercentage) {
      for (const [newStart, info] of newSessionInfo) {
        if (!newStartsWithExistingBackups.has(newStart)) {
          const count = Math.max(
            1,
            Math.floor((info.count * backupPercentage) / 100),
          );
          for (let i = 0; i < count; i++) {
            backupsToInsert.push({
              startDate: newStart,
              endDate: info.endDate,
            });
          }
        }
      }
    }

    // 5. Optional confirmation dialog (only if the caller requested it and there are changes).
    const hasChanges =
      examsToInsert.length ||
      examsToUpdate.length ||
      examsToDelete.length ||
      backupsToInsert.length ||
      backupsToUpdate.length ||
      backupsToDelete.length;

    if (opts.confirm && hasChanges) {
      const details: string[] = [];
      if (examsToInsert.length) {
        const n = examsToInsert.length;
        const [noun, adj] = pluralAr(n, 'اختبار', 'اختباران', 'اختبارات', 'جديد', 'جديدين', 'جديدة');
        const prefix = n > 2 ? `${n} ` : '';
        details.push(`${RLM}• ${prefix}${noun} ${adj}`);
      }
      if (examsToUpdate.length) {
        const n = examsToUpdate.length;
        const [noun] = pluralAr(n, 'اختبار', 'اختباران', 'اختبارات');
        const prefix = n > 2 ? `${n} ` : '';
        details.push(
          `${RLM}• ${prefix}${noun} سيتم تعديل توقيتها` +
            (assignmentsPreservedOnUpdate ? ` (الحفاظ على ${assignmentsPreservedOnUpdate} تعيين)` : ''),
        );
      }
      if (examsToDelete.length) {
        const n = examsToDelete.length;
        const [noun] = pluralAr(n, 'اختبار', 'اختباران', 'اختبارات');
        const prefix = n > 2 ? `${n} ` : '';
        details.push(
          `${RLM}• ${prefix}${noun} سيتم حذفها` +
            (assignmentsLostOnDelete ? ` (فقدان ${assignmentsLostOnDelete} تعيين)` : ''),
        );
      }
      if (backupsToInsert.length) {
        const n = backupsToInsert.length;
        const [noun, adj] = pluralAr(n, 'حصة احتياط', 'حصتان احتياط', 'حصص احتياط', 'جديدة', 'جديدتان', 'جديدة');
        const prefix = n > 2 ? `${n} ` : '';
        details.push(`${RLM}• ${prefix}${noun} ${adj}`);
      }
      if (backupsToUpdate.length) {
        const n = backupsToUpdate.length;
        const [noun] = pluralAr(n, 'حصة احتياط', 'حصتان احتياط', 'حصص احتياط');
        const prefix = n > 2 ? `${n} ` : '';
        details.push(
          `${RLM}• ${prefix}${noun} سيتم نقل توقيتها` +
            (backupAssignmentsPreservedOnShift ? ` (الحفاظ على ${backupAssignmentsPreservedOnShift} تعيين)` : ''),
        );
      }
      if (backupsToDelete.length) {
        const n = backupsToDelete.length;
        const [noun] = pluralAr(n, 'حصة احتياط', 'حصتان احتياط', 'حصص احتياط');
        const prefix = n > 2 ? `${n} ` : '';
        details.push(
          `${RLM}• ${prefix}${noun} سيتم حذفها` +
            (backupAssignmentsLostOnDelete ? ` (فقدان ${backupAssignmentsLostOnDelete} تعيين)` : ''),
        );
      }

      const hasLosses =
        assignmentsLostOnDelete > 0 || backupAssignmentsLostOnDelete > 0;

      const options: MessageBoxOptions = {
        type: hasLosses ? 'warning' : 'question',
        buttons: ['موافق', 'رجوع'],
        defaultId: 0,
        title: hasLosses ? '!إحذر' : 'تأكيد',
        message: 'سيتم تطبيق التعديلات التالية على الرزنامة:',
        detail: details.join('\n'),
      };
      const response = await dialog.showMessageBox(mainWindow!, options);
      if (response.response !== 0) return null;
    }
    //save calendar
    store.set('calendar', calendar);
    store.set('trimester', trimester);
    // 6. Apply the diff atomically.
    await sequelize.transaction(async (t) => {
      if (examsToDelete.length)
        await Exam.destroy({
          where: { id: { [Op.in]: examsToDelete } },
          transaction: t,
        });
      if (examsToUpdate.length)
        await Promise.all(
          examsToUpdate.map((u) =>
            Exam.update(
              {
                startDate: u.startDate,
                endDate: u.endDate,
                duration: u.duration,
              },
              { where: { id: u.id }, transaction: t },
            ),
          ),
        );
      if (examsToInsert.length)
        await Exam.bulkCreate(examsToInsert, { transaction: t });
      if (backupsToDelete.length)
        await Backup.destroy({
          where: { id: { [Op.in]: backupsToDelete } },
          transaction: t,
        });
      if (backupsToUpdate.length)
        await Promise.all(
          backupsToUpdate.map((u) =>
            Backup.update(
              { startDate: u.startDate, endDate: u.endDate },
              { where: { id: u.id }, transaction: t },
            ),
          ),
        );
      if (backupsToInsert.length)
        await Backup.bulkCreate(backupsToInsert, { transaction: t });
    });

    return {
      exams: {
        created: examsToInsert.length,
        timeUpdated: examsToUpdate.length,
        deleted: examsToDelete.length,
        unchanged,
        assignmentsPreservedOnUpdate,
        assignmentsLostOnDelete,
      },
      backups: {
        created: backupsToInsert.length,
        shifted: backupsToUpdate.length,
        deleted: backupsToDelete.length,
        assignmentsPreservedOnShift: backupAssignmentsPreservedOnShift,
        assignmentsLostOnDelete: backupAssignmentsLostOnDelete,
      },
    };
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
