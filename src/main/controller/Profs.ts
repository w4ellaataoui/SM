import dayjs from 'dayjs';
import { ipcMain } from 'electron';
import { Op } from 'sequelize';
import { Class, Prof, Subject, SubjectProf, Teaches } from './../models';

ipcMain.on('fetch-profs', async function (event, query) {
  const where = query?.specialityFilter
    ? { specialityId: query?.specialityFilter }
    : {};

  try {
    const data = await Prof.findAll({
      nest: true,
      include: [
        {
          //** association: 'speciality' (works too) */
          model: Subject,
          as: 'speciality', // Alias used in the model definition
          attributes: ['id', 'name'], // Include only necessary attributes from Subject
        },
        {
          //todo  filter on teached subject if exists in query
          model: Subject,
          as: 'subjects', // Alias used in the model definition
          attributes: ['id', 'name'], // Include only necessary attributes from Subject
          through: { attributes: [] },
        },
      ],
      where,
    });
    event.sender.send('fetched-profs', JSON.stringify(data, null, 2));
  } catch (error) {
    event.sender.send('fetched-profs', { error: 'لقد حدث خطأ!' });
  }
});
ipcMain.on('add-prof', async function (event, data) {
  try {
    const prof = await Prof.create(data.prof);
    // Retrieve subjects by their IDs
    const subjects = await Subject.findAll({
      where: { id: data.subjectIds },
    });

    if (subjects.length !== data.subjectIds.length) {
      console.error('One or more subjects not found');
      throw new Error();
    }

    //@ts-ignore
    await prof.addSubjects(subjects);
    await prof.save();
    event.sender.send('prof-added', prof.toJSON());
  } catch (error) {
    event.sender.send('prof-added', { error: 'لقد حدث خطأ!' });
  }
});
ipcMain.on('update-prof', async function (event, data) {
  try {
    const prof = await Prof.findByPk(data.id, { rejectOnEmpty: true });
    await prof.update(data.prof);
    // todo test if the prof has affected classes for the changed subjects before removing them
    //Delete old teached subject
    await SubjectProf.destroy({
      where: { profId: data.id },
    });
    // Retrieve subjects by their IDs
    const subjects = await Subject.findAll({
      where: { id: data.subjectIds },
    });

    if (subjects.length !== data.subjectIds.length) {
      console.error('One or more subjects not found');
      throw new Error();
    }

    //@ts-ignore
    await prof.addSubjects(subjects);
    event.sender.send('prof-updated', prof.toJSON());
  } catch (error) {
    event.sender.send('prof-updated', { error: 'لقد حدث خطأ!' });
  }
});
ipcMain.on('delete-prof', async function (event, payload) {
  try {
    const ids: number[] = Array.isArray(payload) ? payload : [payload];
    await Prof.destroy({ where: { id: { [Op.in]: ids } } });
    event.sender.send('prof-deleted', ids);
  } catch (error) {
    event.sender.send('prof-deleted', { error: 'لقد حدث خطأ!' });
  }
});

ipcMain.on('import-profs', async function (event, data) {
  try {
    const rows: Array<{
      name: string;
      speciality?: string | null;
    }> = data?.rows || [];

    if (!rows.length) throw new Error('no rows');

    // Preload all subjects once and build a lookup by normalized name
    const allSubjects = await Subject.findAll();
    const normalize = (s: string) =>
      s
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase()
        .replace(/[\u06CC]/g, '\u064A')  // Farsi yeh → Arabic yeh
        .replace(/[\u06A9]/g, '\u0643')  // Farsi kaf → Arabic kaf
        .replace(/[\u0629]/g, '\u0647')  // teh marbuta → heh (optional loose match)
        .replace(/^[\u0627\u0644]{2}/, ''); // strip leading ال
    const subjectsByName = new Map<string, any>();
    allSubjects.forEach((s: any) => {
      subjectsByName.set(normalize(s.name), s);
    });
    const findSubject = (raw: string): any => {
      const key = normalize(raw);
      // 1. exact match after normalization
      if (subjectsByName.has(key)) return subjectsByName.get(key);
      // 2. file value contains a DB key (e.g. "الرياضيات" contains "رياضيات")
      for (const [dbKey, subject] of subjectsByName) {
        if (key.includes(dbKey) || dbKey.includes(key)) return subject;
      }
      return null;
    };

    let created = 0;
    const errors: Array<{ row: number; name: string; reason: string }> = [];

    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      try {
        const name = String(row.name || '').trim();
        const specialityName = String(row.speciality || '').trim();
        if (!name) {
          errors.push({ row: i + 1, name: '', reason: 'missing name' });
          continue;
        }
        if (!specialityName) {
          errors.push({ row: i + 1, name, reason: 'missing speciality' });
          continue;
        }
        const subject = findSubject(specialityName);
        if (!subject) {
          errors.push({
            row: i + 1,
            name,
            reason: `الإختصاص غير موجود: ${specialityName}`,
          });
          continue;
        }
        const prof = await Prof.create({
          name,
          specialityId: subject.id,
        } as any);
        //@ts-ignore
        await prof.addSubjects([subject]);
        created += 1;
      } catch (e: any) {
        errors.push({ row: i + 1, name: String(row.name || '').trim(), reason: e?.message?.includes('unknown speciality') ? `اختصاص غير معروف: ${String(row.speciality || '').trim()}` : 'حدث خطأ' });
      }
    }

    event.sender.send('profs-imported', { created, errors });
  } catch (error) {
    event.sender.send('profs-imported', { error: 'لقد حدث خطأ!' });
  }
});

ipcMain.on('fetch-profs-by-subject', async function (event, query) {
  try {
    const profs = await SubjectProf.findAll({
      nest: true,
      include: [
        {
          model: Prof,
          include: [{ model: Subject, as: 'speciality' }],
        },
      ],
      where: {
        subjectId: query.subjectId,
      },
    });

    event.sender.send('fetched-profs-by-subject', {
      data: JSON.parse(JSON.stringify(profs, null, 2)),
    });
  } catch (error) {
    event.sender.send('fetched-profs-by-subject', { error: 'لقد حدث خطأ!' });
    console.log('err', error);
  }
});
ipcMain.on('fetch-prof-classes', async function (event, query) {
  try {
    const classes = await Teaches.findAll({
      include: [
        {
          model: SubjectProf,
          where: {
            profId: query.profId,
          },
          include: [{ model: Subject, attributes: ['name', 'id'] }],
        },
        { model: Class },
      ],
    });
    event.sender.send('fetched-prof-classes', {
      data: JSON.parse(JSON.stringify(classes, null, 2)),
    });
  } catch (error) {
    event.sender.send('fetched-prof-classes', { error: 'لقد حدث خطأ!' });
    console.log('err', error);
  }
});
ipcMain.on('fetch-prof-surveillance', async function (event, query) {
  try {
    const profs = await Prof.findAll({
      nest: true,
      include: [
        {
          association: 'surveillance',
          attributes: ['startDate', 'endDate'],
        },
        {
          association: 'backups',
          attributes: ['startDate', 'endDate'],
        },
      ],
    });

    const profsSurveillance = profs
      .map((prof) => ({
        ...prof.toJSON(),
        sessions: [
          ...(prof?.surveillance || []),
          ...(prof?.backups || []),
        ].sort((a: any, b: any) =>
          dayjs(a.startDate).isBefore(dayjs(b.startDate)) ? -1 : 1,
        ),
      }))
      .filter((prof) => !!prof.sessions.length);
    event.sender.send('fetched-prof-surveillance', {
      data: JSON.parse(JSON.stringify(profsSurveillance, null, 2)),
    });
  } catch (error) {
    event.sender.send('fetched-prof-surveillance', { error: 'لقد حدث خطأ!' });
    console.log('err', error);
  }
});
