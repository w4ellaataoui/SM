import { ipcMain } from 'electron';
import { Group } from '../models';

ipcMain.on('change-groups-sizes', async function (event, query) {
  try {
    query.groups.forEach(async (group: any) => {
      const instance = await Group.findByPk(group.id, {
        rejectOnEmpty: true,
      });
      instance.size = group.size;
      await instance.save();
    });
    event.sender.send('changed-groups-sizes', { classId: query.classId });
  } catch (error) {
    event.sender.send('changed-groups-sizes', { error: 'لقد حدث خطأ!' });
    console.log('err', error);
  }
});
