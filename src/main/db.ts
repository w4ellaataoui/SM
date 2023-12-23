import { Sequelize } from 'sequelize';
export const sequelize = new Sequelize('database', 'user', 'password', {
  dialect: 'sqlite',
  dialectOptions: {
    calcallback: () => {},
  },
  logging: false,
  pool: {
    max: 5,
    min: 0,
    idle: 10000,
  },
  storage: './database.sqlite',
} as any);
