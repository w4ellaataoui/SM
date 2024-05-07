import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../db';
import { Exam } from './Exam';

export interface ClassroomModel
  extends Model<
    InferAttributes<ClassroomModel>,
    InferCreationAttributes<ClassroomModel>
  > {
  id: CreationOptional<number>;
  name: string;
  size?: number;
  examId?: number;
}

export const Classroom = sequelize.define<ClassroomModel>(
  'Classroom',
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
    tableName: 'Classrooms',
    freezeTableName: true,
  },
);
Classroom.belongsTo(Exam);
