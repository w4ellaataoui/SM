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
    passable: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: true,
    },
    examDuration1: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    examDuration2: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    examDuration3: {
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
  as: 'studiedBy',
  foreignKey: 'subjectId',
  onDelete: 'CASCADE', // or 'SET NULL', 'NO ACTION', etc.
});
LevelSubject.belongsTo(Subject, {
  foreignKey: 'subjectId',
});
LevelSubject.belongsTo(Level, {
  foreignKey: 'levelId',
});
