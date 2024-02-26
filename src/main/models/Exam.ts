import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../db';
import { LevelSubject } from './LevelSubject';
import { Class } from './Class';
import { Group } from './Group';
interface ExamModel
  extends Model<
    InferAttributes<ExamModel>,
    InferCreationAttributes<ExamModel>
  > {
  id: CreationOptional<number>;
  date: string;
  duration: number;
  levelSubjectId?: number;
  classId?: number;
  groupId?: number;
}

export const Exam = sequelize.define<ExamModel>(
  'Exam',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },

    date: {
      type: DataTypes.DATE,
    },
    duration: {
      type: DataTypes.FLOAT,
    },
    groupId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    tableName: 'Exams',
    freezeTableName: true,
  },
);
Exam.belongsTo(LevelSubject, {
  foreignKey: 'levelSubjectId',
});

Exam.belongsTo(Class, {
  foreignKey: 'classId',
});
Exam.belongsTo(Group, {
  //   foreignKeyConstraint: false,
  foreignKey: 'groupId',
});
