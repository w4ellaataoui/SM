import { Backup, Class, Exam, Level, Teaches } from './../models';
import { ipcMain } from 'electron';
import { store } from '../store';
ipcMain.on('fetch-levels', async function (event, query) {
  try {
    let levels = await Level.findAll({
      nest: true,
      include: [
        {
          association: 'studies',
          through: { attributes: [] },
        },
        {
          association: 'classes',
        },
      ],
      where: query?.activeOnly ? { active: true } : undefined,
    });
    let parsedLevels = JSON.parse(JSON.stringify(levels, null, 2));
    parsedLevels = parsedLevels.map((level: any) => {
      let totalGroups = level.nbrClass;
      level.classes.forEach((c: any) => {
        if (c.divided) totalGroups += 1;
      });
      return { ...level, totalGroups };
    });
    event.sender.send('fetched-levels', {
      levels: parsedLevels,
    });
  } catch (error) {
    console.log('err', error);
    event.sender.send('fetched-levels', { error: 'لقد حدث خطأ!' });
  }
});
ipcMain.on('define-levels', async function (event, levelsPayload) {
  const levels = await Level.findAll();
  try {
    levels.forEach((level: any) => {
      const updatedLevel = levelsPayload.find(
        (lvl: any) => lvl.id === level.id,
      );
      level.set({
        active: !!updatedLevel,
        nbrClass: updatedLevel?.nbrClass || null,
      });
      level.save();
    });
  } catch (error) {
    event.sender.send('levels-defined', {
      error: true,
      message: 'خطأ في حفظ المستويات!',
    });
  }
  try {
    //delete old classes:
    await Class.destroy({
      where: {},
    });
    //delete store date:
    store.delete('calendar');
    store.delete('backupPercentage');
    //reset data:
    await Exam.destroy({
      where: {},
    });
    await Backup.destroy({
      where: {},
    });
    await Teaches.destroy({
      where: {},
    });
    //create classes
    const levels = await Level.findAll();
    levels
      .filter((level) => level.get('active'))
      .forEach(async (level: any) => {
        for (let index = 0; index < level.get('nbrClass'); index++) {
          try {
            const classInstance = await Class.create({
              name: `${index + 1}\u200E ${level.get('abbrev')}`,
              LevelId: level.id,
            });
            await classInstance.save();
          } catch (error) {
            throw new Error();
          }
        }
      });
    event.sender.send('levels-defined', { success: true });
  } catch (error) {
    event.sender.send('levels-defined', {
      error: true,
      message: 'خطأ في حفظ اللأقسام!',
    });
  }
});
