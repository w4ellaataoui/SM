import { Op, Sequelize } from 'sequelize';
import { LevelSubject, Prof, Subject, SubjectProf } from './../models';
import { app, ipcMain, dialog } from 'electron';
ipcMain.on('fetch-subjects', async function (event, query) {
  const { count, rows: data } = await Subject.findAndCountAll({ raw: true });
  event.sender.send('fetched-subjects', { data, count });
});
ipcMain.on('update-subject', async function (event, updatedSubject) {
  try {
    const subject = await Subject.findByPk(updatedSubject.id, {
      rejectOnEmpty: true,
    });
    subject.passable = updatedSubject.passable;
    await subject.save();
    event.sender.send('updated-subject', {
      error: false,
    });
  } catch (error) {
    event.sender.send('updated-subject', {
      error: 'لقد حدث خطأ في حفظ المادة!',
    });
  }
});
ipcMain.on('add-subject', async function (event, { studiedBy, ...payload }) {
  try {
    const subject = await Subject.create({
      ...payload,
    });
    await subject.save();
    const studiedByPayload = studiedBy.map((levelId: number) => ({
      subjectId: subject.getDataValue('id'),
      levelId,
    }));
    await LevelSubject.bulkCreate(studiedByPayload);
    event.sender.send('added-subject', {
      subject: subject.toJSON(),
    });
  } catch (error) {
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
    event.sender.send('add-subject', {
      error: 'لقد حدث خطأ في حذف المادة!',
    });
  }
});
