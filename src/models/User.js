const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const bcrypt = require('bcryptjs');

//таблица users в бд
const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  username: { type: DataTypes.STRING(50), unique: true, allowNull: false },
  email: { type: DataTypes.STRING(100), unique: true, allowNull: false },
  password_hash: { type: DataTypes.STRING(255), allowNull: false },
  gems: { type: DataTypes.INTEGER, defaultValue: 2000 },
  leveling_materials: { type: DataTypes.INTEGER, defaultValue: 500 },  
  coins: { type: DataTypes.INTEGER, defaultValue: 200 },               
  level: { type: DataTypes.INTEGER, defaultValue: 1 },
  gacha_pity: { type: DataTypes.INTEGER, defaultValue: 0 }
}, {
  tableName: 'users',           
  timestamps: false,            
  underscored: true,            
  hooks: {
    beforeCreate: async (user) => {
      if (user.password_hash) {
        user.password_hash = await bcrypt.hash(user.password_hash, 10);
      }
    }
  }
});

User.prototype.validatePassword = async function(password) {
  return bcrypt.compare(password, this.password_hash);
};

module.exports = User;