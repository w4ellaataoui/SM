import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../db';
interface SubjectModel
  extends Model<
    InferAttributes<SubjectModel>,
    InferCreationAttributes<SubjectModel>
  > {
  id: CreationOptional<number>;
  name: string;
  passable: boolean;
  deletable: boolean;
}
export const Subject = sequelize.define<SubjectModel>(
  'Subject',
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
    passable: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: true,
    },
    deletable: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: false,
    },
  },
  {
    tableName: 'Subjects',
    freezeTableName: true,
  },
);
