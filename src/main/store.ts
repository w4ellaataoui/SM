import { ipcMain } from 'electron';

import Store from 'electron-store';

export const store = new Store({ defaults: { test: 'bye' } });

// IPC listener
ipcMain.on('electron-store-get', async (event, val) => {
  event.returnValue = store.get(val);
});
ipcMain.on('electron-store-set', async (_event, key, val) => {
  store.set(key, val);
});
ipcMain.on('electron-store-has', async (event, key) => {
  event.returnValue = store.has(key);
});
ipcMain.on('electron-store-reset', async (_event, key) => {
  store.reset(key);
});
ipcMain.on('electron-store-delete', async (_event, key) => {
  store.delete(key);
});

// store.clear()  