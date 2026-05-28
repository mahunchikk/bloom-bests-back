const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

//таблица user_quests в бд
const UserQuest = sequelize.define('UserQuest', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  quest_template_id: { type: DataTypes.INTEGER, allowNull: false },
  type: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.STRING, allowNull: false },
  current: { type: DataTypes.INTEGER, defaultValue: 0 },
  required: { type: DataTypes.INTEGER, allowNull: false },
  completed: { type: DataTypes.BOOLEAN, defaultValue: false },
  reward_claimed: { type: DataTypes.BOOLEAN, defaultValue: false },
  rewards: { type: DataTypes.JSON, allowNull: false },
  date: { type: DataTypes.DATEONLY, defaultValue: DataTypes.NOW }
}, {
  tableName: 'user_quests',
  timestamps: true,
  underscored: true
});

module.exports = UserQuest;