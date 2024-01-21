import { DataTypes } from 'sequelize';
import { sequelize } from '../db';
import { Level } from './Level';
import { Subject } from './Subject';

export const LevelSubject = sequelize.define(
  'LevelSubject',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    durationSem1: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    durationSem2: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    durationSem3: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
  },
  {
    tableName: 'LevelSubject',
    freezeTableName: true,
  },
);
Level.belongsToMany(Subject, {
  through: LevelSubject,
  as: 'studies',
  foreignKey: 'levelId',
});

Subject.belongsToMany(Level, {
  through: LevelSubject,
  foreignKey: 'subjectId',
  onDelete: 'CASCADE', // or 'SET NULL', 'NO ACTION', etc.
});
