import { Sequelize } from 'sequelize';
export const sequelize = new Sequelize('database', 'user', 'password', {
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
  storage: './database.sqlite',
} as any);
