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
import { Prof } from './Prof';
import { Classroom } from './Classroom';
export interface ExamModel
  extends Model<
    InferAttributes<ExamModel>,
    InferCreationAttributes<ExamModel>
  > {
  id: CreationOptional<number>;
  startDate: string;
  endDate: string;
  duration: number;
  levelSubjectId?: number;
  classId?: number;
  groupId?: number;
  observerId?: number;
  classroomId?: number;
}

export const Exam = sequelize.define<ExamModel>(
  'Exam',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },

    startDate: {
      type: DataTypes.DATE,
    },
    endDate: {
      type: DataTypes.DATE,
    },
    duration: {
      type: DataTypes.FLOAT,
    },
    groupId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    observerId: {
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
// Class.hasMany(Exam, { as: 'exams', foreignKey: 'classId' }); //check this duplicated classId ?
Exam.belongsTo(Group, {
  foreignKey: 'groupId',
});
Exam.belongsTo(Prof, {
  as: 'observer',
  foreignKey: 'observerId',
});
Exam.belongsTo(Classroom, {
  as: 'classroom',
  foreignKey: 'classroomId',
});
Classroom.hasMany(Exam, {
  as: 'exams',
  foreignKey: 'classroomId',
});

Prof.hasMany(Exam, {
  as: 'surveillance',
  foreignKey: 'observerId',
});
