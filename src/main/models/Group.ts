import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../db';
import { Class } from './Class';

interface GroupModel
  extends Model<
    InferAttributes<GroupModel>,
    InferCreationAttributes<GroupModel>
  > {
  id: CreationOptional<number>;
  name: string;
  size: number;
  ClassId?: number;
}

export const Group = sequelize.define<GroupModel>(
  'Group',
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
  },
  {
    tableName: 'Groups',
    freezeTableName: true,
  },
);
Group.belongsTo(Class);
Class.hasMany(Group, {
  as: 'groups',
  foreignKey: 'classId',
  onDelete: 'CASCADE',
});
