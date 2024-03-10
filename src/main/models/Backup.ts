import {
  CreationOptional,
  DataTypes,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../db';
import { Prof } from './Prof';
export interface BackupModel
  extends Model<
    InferAttributes<BackupModel>,
    InferCreationAttributes<BackupModel>
  > {
  id: CreationOptional<number>;
  startDate: string;
  endDate: string;
  profId?: number;
}

export const Backup = sequelize.define<BackupModel>(
  'Backup',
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
    profId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    tableName: 'Backups',
    freezeTableName: true,
  },
);

Backup.belongsTo(Prof, {
  foreignKey: 'profId',
});
Prof.hasMany(Backup, {
  as: 'backups',
  foreignKey: 'profId',
});
