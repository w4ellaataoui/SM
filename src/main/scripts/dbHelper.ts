import path from 'path';
import os from 'os';
import { Sequelize } from 'sequelize';

/**
 * Get the database path for the current environment
 * - In Electron: uses app.getPath('userData')
 * - In Node scripts: uses system temp or home directory
 */
export const getDbPathForContext = (): string => {
  try {
    // Try to use Electron app if available
    const { app } = require('electron');
    return path.join(app.getPath('userData'), 'database.sqlite');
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
    
    return path.join(userDataDir, 'database.sqlite');
  }
};

/**
 * Create a Sequelize instance for scripts
 * This function is similar to the one in db.ts but works in both contexts
 */
export const createSequelizeInstance = (): Sequelize => {
  const dbPath = getDbPathForContext();

  return new Sequelize('database', 'user', 'password', {
    dialect: 'sqlite',
    dialectOptions: {
      callback: () => {},
    },
    logging: false,
    pool: {
      max: 1,
      min: 1,
      idle: 10000,
    },
    storage: dbPath,
  } as any);
};

/**
 * Initialize the Sequelize instance for scripts and inject it into require cache
 * This ensures that models importing from db.ts get our instance instead of trying to use Electron
 */
export const initializeSequelizeForScripts = (): Sequelize => {
  const sequelizeInstance = createSequelizeInstance();

  // Inject into require cache so models get this instance when they import from db.ts
  const dbPath = path.resolve(__dirname, '../db.ts');
  if (require.cache[dbPath]) {
    delete require.cache[dbPath];
  }

  // Create a mock module for db.ts
  require.cache[dbPath] = {
    exports: {
      sequelize: sequelizeInstance,
      getDbPath: getDbPathForContext,
    },
  } as any;

  return sequelizeInstance;
};
