import { DataTypes } from 'sequelize';
import { sequelize } from '../db';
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
    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    nbrClass: {
      type: DataTypes.INTEGER,
    },
    abbrev: {
      type: DataTypes.STRING,
    },
  },
  {
    tableName: 'Levels',
    freezeTableName: true,
  },
);
