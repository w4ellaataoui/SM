import { sequelize } from '../db';
import { Level } from './Level';
import { Prof } from './Prof';

const LevelProf = sequelize.define(
  'LevelProf',
  {},
  {
    tableName: 'LevelProf',
    freezeTableName: true,
  },
);
Level.belongsToMany(Prof, { through: LevelProf });
Prof.belongsToMany(Level, { through: LevelProf });
