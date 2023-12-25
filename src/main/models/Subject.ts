import { DataTypes } from 'sequelize';
import { sequelize } from '../db';
export const Subject = sequelize.define(
  'Subject',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    code: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    passable: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue:true
    },
  },
  {
    tableName: 'Subjects',
    freezeTableName: true,
  },
);
