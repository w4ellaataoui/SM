import { sequelize } from '../db';
import { Prof } from './Prof';
import { Subject } from './Subject';

export const SubjectProf = sequelize.define(
  'SubjectProf',
  {},
  {
    tableName: 'SubjectProf',
    freezeTableName: true,
  },
);
Subject.belongsToMany(Prof, { through: SubjectProf, foreignKey: 'subjectId' });
Prof.belongsToMany(Subject, {
  through: SubjectProf,
  as: 'subjects',
  foreignKey: 'profId',
  onDelete: 'CASCADE', // or 'SET NULL', 'NO ACTION', etc.
});
