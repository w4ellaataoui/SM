import { DataTypes } from 'sequelize';
import { sequelize } from '../db';
import { Level } from './Level';
import { Subject } from './Subject';

const Exam = sequelize.define(
  'ActorMovies',
  {
    levelId: {
      type: DataTypes.INTEGER,
      references: {
        model: Level,
        key: 'id',
      },
    },
    subjectId: {
      type: DataTypes.INTEGER,
      references: {
        model: Subject,
        key: 'id',
      },
    },
    duration: {
      type: DataTypes.FLOAT,
    },
  },
  {
    tableName: 'Exams',
    freezeTableName: true,
  },
);
Level.belongsToMany(Subject, { through: Exam });
Subject.belongsToMany(Level, { through: Exam });
