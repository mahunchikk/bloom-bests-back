const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

//таблица user_interactive в бд
const UserInteractive = sequelize.define('UserInteractive', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true},
  user_id: { type: DataTypes.INTEGER, allowNull: false},
  cloud_last_claimed: { type: DataTypes.STRING, allowNull: true}, //облако
  scarecrow_last_claimed: { type: DataTypes.STRING, allowNull: true}, //пугало
  bush_last_claimed: { type: DataTypes.STRING, allowNull: true}, //сорняк
}, {
  tableName: 'user_interactive',
  timestamps: true,
  underscored: true
});

module.exports = UserInteractive;