import { sequelize } from '../db';
import { SubjectProf } from './SubjectProf';
import { Class } from './Class';
import { DataTypes } from 'sequelize';
import { Prof } from './Prof';

export const Teaches = sequelize.define(
  'Teaches',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
  },
  {
    tableName: 'Teaches',
    freezeTableName: true,
  },
);
SubjectProf.belongsToMany(Class, {
  through: Teaches,
  foreignKey: 'subjectProfId',
});
Class.belongsToMany(SubjectProf, {
  through: Teaches,
  as: 'teachedBy',
  foreignKey: 'classId',
  onDelete: 'CASCADE', // or 'SET NULL', 'NO ACTION', etc.
});
Teaches.belongsTo(SubjectProf, {
  foreignKey: 'subjectProfId',
});
Teaches.belongsTo(Class, {
  foreignKey: 'classId',
});
