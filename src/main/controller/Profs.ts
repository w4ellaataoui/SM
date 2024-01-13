import { Prof, Subject, SubjectProf } from './../models';
import { ipcMain } from 'electron';
ipcMain.on('fetch-profs', async function (event, _query) {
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
          // association: 'subjects',
          model: Subject,
          as: 'subjects', // Alias used in the model definition
          attributes: ['id', 'name'], // Include only necessary attributes from Subject
          through: { attributes: [] }, // Exclude Enrollment attributes from the result
        },
      ],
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
ipcMain.on('delete-prof', async function (event, id) {
  try {
    await Prof.destroy({
      where: { id },
    });

    event.sender.send('prof-deleted', id);
  } catch (error) {
    event.sender.send('prof-deleted', { error: 'لقد حدث خطأ!' });
  }
});
