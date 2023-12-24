import { DataTypes } from 'sequelize';
import { sequelize } from '../db';
import { Class } from './Class';
export const Level = sequelize.define(
  'Level',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  {
    tableName: 'Levels',
    freezeTableName: true,
  },
);
