import { DataTypes } from 'sequelize';
import { sequelize } from '../db';
import { Level } from './Level';
import { Subject } from './Subject';

const LevelSubject = sequelize.define(
  'LevelSubject',
  {
    duration: {
      type: DataTypes.FLOAT,
    },
  },
  {
    tableName: 'LevelSubject',
    freezeTableName: true,
  },
);
Level.belongsToMany(Subject, { through: LevelSubject });
Subject.belongsToMany(Level, { through: LevelSubject });
