import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../db';
import { Level } from './Level';

export interface ClassModel
  extends Model<
    InferAttributes<ClassModel>,
    InferCreationAttributes<ClassModel>
  > {
  id: CreationOptional<number>;
  name: string;
  size?: number;
  divided?: boolean;
  LevelId?: number;
}

export const Class = sequelize.define<ClassModel>(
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
      allowNull: true,
    },
    divided: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: false,
    },
  },
  {
    tableName: 'Classes',
    freezeTableName: true,
  },
);
Class.belongsTo(Level);
Level.hasMany(Class, { as: 'classes' });
