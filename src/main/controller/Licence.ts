import os from 'os';
import { ipcMain } from 'electron';
//const defaultGateway = require('default-gateway');
import defaultGateway from 'default-gateway';
import { storeMacAddressForSchool } from '../sanity';
import { store } from '../store';
import { checkLicence } from '../util';

// Get MAC address of the default network interface (the one with internet connection)
function getDefaultMacAddress(): string | null {
  try {
    const { gateway } = defaultGateway.gateway4sync();
    const details = os.networkInterfaces()[gateway];
    const ipv4Detail = details?.find((d: any) => d.family === 'IPv4' && !d.internal);
    return ipv4Detail?.mac || null;
  } catch (e) {
    return null;
  }
}
ipcMain.on('check-licence', async function (event, query) {
  //also maybe check last modified date if its more than 24hrs refetch the infos
  try {
    const { isValid } = await checkLicence(query.licence);
    if (!isValid)
      return event.sender.send('checked-licence', {
        error: 'لقد انتهت مدّة الاشتراك الخاصة بك',
      });
    event.sender.send('checked-licence', { subscribed: true });
  } catch (error: any) {
    event.sender.send('checked-licence', { error: error.message ?? 'حدث خطأ' });
  }
});
ipcMain.on('enter-licence-key', async function (event, query) {
  try {
    const { isValid, macAddress } = await checkLicence(query.licence, true);
    const pcMacAddresses = Object.values(os.networkInterfaces())
      .flat()
      .filter((details: any) => details.family === 'IPv4' && !details.internal)
      .map((detail: any) => detail.mac)
    if (!isValid || (macAddress ? !pcMacAddresses.includes(macAddress) : false))
      return event.sender.send('entered-licence-key', {
        error: 'مفتاح الاشتراك غير صالح للاستخدام',
      });
    const defaultMac = getDefaultMacAddress() || pcMacAddresses[0];
    storeMacAddressForSchool(query.licence, defaultMac);
    store.set('licence', query.licence);
    event.sender.send('entered-licence-key', {
      message: 'تم إدخال مفتاح الاشتراك بنجاح',
    });
  } catch (error) {
    event.sender.send('entered-licence-key', { error: 'حدث خطأ' });
  }
});
