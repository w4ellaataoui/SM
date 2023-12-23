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
  },
  {
    tableName: 'Subjects',
    freezeTableName: true,
  },
);

// Subject.belongsTo(Supplier, { foreignKey: 'supplierId', targetKey: 'id' });

// const { Model, DataTypes } = require('sequelize');
// import { sequelize } from '../db';

// export class Subject extends Model {}

// Subject.init(
//   {
//     id: {
//       type: DataTypes.INTEGER,
//       autoIncrement: true,
//       primaryKey: true,
//     },
//     code: {
//       type: DataTypes.STRING,
//       allowNull: false,
//     },
//     name: {
//       type: DataTypes.STRING,
//       allowNull: false,
//     },
//   },
//   {
//     sequelize: sequelize,
//     tableName: 'subjects',
//     freezeTableName: true,
//   },
// );
