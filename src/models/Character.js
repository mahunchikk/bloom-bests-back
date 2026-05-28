const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

//таблица characters в бд
const Character = sequelize.define('Character', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true},
  name: { type: DataTypes.STRING(100), allowNull: false},
  rarity: { type: DataTypes.ENUM('common','epic', 'legendary'), allowNull: false},
  base_hp: { type: DataTypes.INTEGER, allowNull: false},
  base_attack: { type: DataTypes.INTEGER, allowNull: false},
  base_defense: { type: DataTypes.INTEGER, allowNull: false},
  attack_time: { type: DataTypes.INTEGER, defaultValue: 5000},
  cooldown: { type: DataTypes.INTEGER, defaultValue: 10000},
  sprite_url: DataTypes.STRING(255),
  splash_art_url: DataTypes.STRING(255),
  lore: { type: DataTypes.TEXT, allowNull: true} ,
  skill_inform: { type: DataTypes.TEXT, allowNull: true} ,
  skill_icon: { type: DataTypes.STRING(255), allowNull: false},
  skill_damage_multiplier: { type: DataTypes.FLOAT, allowNull: false},
  attack_animation_url: { type: DataTypes.STRING(255), allowNull: true},
  skill_animation_url: { type: DataTypes.STRING(255), allowNull: true},
  role: { type: DataTypes.ENUM('attacker', 'defender', 'support'), defaultValue: 'attacker'},
  skill_effect_percent: { type: DataTypes.INTEGER, defaultValue: 30},
  skill_duration: {type: DataTypes.INTEGER, defaultValue: 5000}
}, {
  tableName: 'characters',
  timestamps: false,
  underscored: true
});

module.exports = Character;