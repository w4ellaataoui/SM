import { DataTypes } from 'sequelize';
import { sequelize } from '../db';
import { Level } from './Level';
export const Class = sequelize.define(
  'Class',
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
    size: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    tableName: 'Classes',
    freezeTableName: true,
  },
);
Class.belongsTo(Level);
