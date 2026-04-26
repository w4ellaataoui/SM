import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../db';
import { Subject } from './Subject';

interface ProfModel
  extends Model<
    InferAttributes<ProfModel>,
    InferCreationAttributes<ProfModel>
  > {
  id: CreationOptional<number>;
  name: string;
  specialityId?: number | null;
  recruitmentDate?: string | null;
  observation?: string;
  surveillance?: [];
  backups?: [];
}

export const Prof = sequelize.define<ProfModel>(
  'Prof',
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
    recruitmentDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    observation: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    tableName: 'Profs',
    freezeTableName: true,
  },
);

Prof.belongsTo(Subject, {
  as: 'speciality',
  foreignKey: 'specialityId',
});
Subject.hasMany(Prof, { foreignKey: 'specialityId' });
