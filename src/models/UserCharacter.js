const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const UserCharacter = sequelize.define('UserCharacter', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true},
  user_id: { type: DataTypes.INTEGER, allowNull: false},
  character_id: { type: DataTypes.INTEGER, allowNull: false},
  level: { type: DataTypes.INTEGER, defaultValue: 1},
  skill_level: { type: DataTypes.INTEGER, defaultValue: 1},
  current_hp: { type: DataTypes.INTEGER, allowNull: false},
  current_attack: { type: DataTypes.INTEGER, allowNull: false},
  current_defense: { type: DataTypes.INTEGER, allowNull: false},
  constellation: { type: DataTypes.INTEGER, defaultValue: 0}, //0-5 созвездий
  soul_stones: { type: DataTypes.INTEGER, defaultValue: 0}, //0-20 соулстонов
}, {
  tableName: 'user_characters',
  timestamps: false,
  underscored: true,
  indexes: [
    {
      unique: true,
      fields: ['user_id', 'character_id']
    }
  ]

});

module.exports = UserCharacter;