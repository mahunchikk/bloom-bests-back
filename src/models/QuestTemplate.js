const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

//таблица quest_templates в бд
const QuestTemplate = sequelize.define('QuestTemplate', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true},
  type: { type: DataTypes.STRING, allowNull: false, unique: true},
  description: { type: DataTypes.STRING, allowNull: false},
  required: { type: DataTypes.INTEGER, allowNull: false},
  rewards: { type: DataTypes.JSON, allowNull: false}
}, {
  tableName: 'quest_templates',
  timestamps: false
});

module.exports = QuestTemplate;