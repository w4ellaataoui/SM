import path from 'path';
import { app } from 'electron';
import { Sequelize } from 'sequelize';

// Path to the SQLite database file (stored in userData to avoid permission issues)
export const getDbPath = () =>
  path.join(app.getPath('userData'), 'database.sqlite');

// Lazy initialization to ensure app is ready when getPath is called
let sequelizeInstance: Sequelize | null = null;

function getSequelize(): Sequelize {
  if (!sequelizeInstance) {
    const dbPath = getDbPath();
    sequelizeInstance = new Sequelize('database', 'user', 'password', {
      dialect: 'sqlite',
      dialectOptions: {
        calcallback: () => {},
      },
      logging: false,
      pool: {
        max: 1,
        min: 1,
        idle: 10000,
      },
      storage: dbPath,
    } as any);
  }
  return sequelizeInstance;
}

export const sequelize = getSequelize();
