import path from 'path';
import os from 'os';
import Store from 'electron-store';

/**
 * Get the store path for the current environment
 * - In Electron: uses app.getPath('userData')
 * - In Node scripts: uses system userData directory based on app name
 */
export const getStorePathForContext = (): string => {
  try {
    // Try to use Electron app if available
    const { app } = require('electron');
    return app.getPath('userData');
  } catch {
    // Fallback for Node scripts - use the same path as Electron would
    // Electron uses the package name "semaine-bloquee" from package.json
    // On Windows: %APPDATA%/semaine-bloquee
    // On macOS: ~/Library/Application Support/semaine-bloquee
    // On Linux: ~/.config/semaine-bloquee
    const appName = 'semaine-bloquee';
    let userDataDir: string;
    
    if (process.platform === 'win32') {
      userDataDir = path.join(process.env.APPDATA || '', appName);
    } else if (process.platform === 'darwin') {
      userDataDir = path.join(os.homedir(), 'Library', 'Application Support', appName);
    } else {
      userDataDir = path.join(os.homedir(), '.config', appName);
    }
    
    return userDataDir;
  }
};

/**
 * Create a Store instance for scripts
 * This function creates a store instance without IPC listeners for use in Node scripts
 * Uses the same userData path as the Electron app
 */
export const createStoreForScripts = (): Store<any> => {
  const cwd = getStorePathForContext();
  return new Store({ 
    defaults: {},
    cwd,
  });
};

/**
 * Initialize the Store instance for scripts and inject it into require cache
 * This ensures that modules importing from store.ts get our instance without IPC listeners
 */
export const initializeStoreForScripts = (): Store<any> => {
  const storeInstance = createStoreForScripts();

  // Inject into require cache so modules get this instance when they import from store.ts
  const storePath = require.resolve('../store');
  if (require.cache[storePath]) {
    delete require.cache[storePath];
  }

  // Create a mock module for store.ts
  require.cache[storePath] = {
    exports: {
      store: storeInstance,
    },
  } as any;

  return storeInstance;
};
