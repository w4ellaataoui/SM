import { Op } from 'sequelize';
import { LevelSubject, Prof, Subject } from './../models';
import { ipcMain } from 'electron';
ipcMain.on('fetch-subjects', async function (event, query) {
  try {
    const data = await Subject.findAll({
      nest: true,
      include: [
        {
          association: 'studiedBy',
        },
      ],
    });
    event.sender.send('fetched-subjects', {
      data: JSON.parse(JSON.stringify(data)),
    });
  } catch (error) {
    console.log('errr', error);
    event.sender.send('fetched-subjects', {});
  }
});
ipcMain.on('update-subject', async function (event, query) {
  try {
    query.studiedBy.map(async (LS: any) => {
      await LevelSubject.update(
        {
          passable: LS.passable,
          examDuration1: LS.examDuration1,
          examDuration2: LS.examDuration2,
          examDuration3: LS.examDuration3,
        },
        {
          where: {
            id: LS.LevelSubject.id,
          },
        },
      );
    });
    event.sender.send('updated-subject', {
      error: false,
    });
  } catch (error) {
    event.sender.send('updated-subject', {
      error: 'لقد حدث خطأ !',
    });
  }
});
ipcMain.on('add-subject', async function (event, { studiedBy, ...payload }) {
  try {
    const subject = await Subject.create({
      ...payload,
    });
    await subject.save();
    const studiedByPayload = studiedBy.map(
      ({ id, passable, examDuration1, examDuration2, examDuration3 }: any) => ({
        subjectId: subject.getDataValue('id'),
        levelId: id,
        passable,
        examDuration1,
        examDuration2,
        examDuration3,
      }),
    );
    await LevelSubject.bulkCreate(studiedByPayload);
    event.sender.send('added-subject', {
      subject: subject.toJSON(),
    });
  } catch (error) {
    console.error(error);
    event.sender.send('add-subject', {
      error: 'لقد حدث خطأ في حفظ المادة!',
    });
  }
});
ipcMain.on('delete-subject', async function (event, id) {
  try {
    const subject = await Subject.findByPk(id, { rejectOnEmpty: true });
    const relatedProfs = await Prof.findAll({
      include: [
        {
          model: Subject,
          as: 'subjects',
          attributes: ['name', 'id'], // Include only necessary attributes from Subject
          through: { attributes: [] },
        },
      ],
      where: {
        [Op.or]: [{ '$subjects.id$': id }, { specialityId: id }],
      },
    });

    if (relatedProfs.length) {
      const relatedProfsNames = relatedProfs
        .map((prof) => prof.getDataValue('name'))
        .join(',');
      return event.sender.send('deleted-subject', {
        error: ` الرجاء حذف الأساتذة الذين يدرسون هذه المادة أولا:
        ${relatedProfsNames}`,
      });
    }
    await subject.destroy();
    event.sender.send('deleted-subject', {
      id,
    });
  } catch (error) {
    console.log('err', error);
    event.sender.send('deleted-subject', {
      error: 'لقد حدث خطأ في حذف المادة!',
    });
  }
});
ipcMain.on('fetch-subjects-by-level', async function (event, query) {
  if (!query.levelId)
    return event.sender.send('fetched-subjects', {
      error: 'لقد حدث خطأ !',
    });
  try {
    const data = await LevelSubject.findAll({
      nest: true,
      where: { levelId: query?.levelId, passable: true },
      include: [
        {
          model: Subject,
          foreignKey: 'subjectId',
        },
      ],
    });
    event.sender.send('fetched-subjects-by-level', {
      data: JSON.parse(JSON.stringify(data)),
    });
  } catch (error) {
    console.log('errr', error);
    event.sender.send('fetched-subjects', {
      error: 'لقد حدث خطأ !',
    });
  }
});
