const User = require('./User');
const Character = require('./Character');
const UserCharacter = require('./UserCharacter');
const QuestTemplate = require('./QuestTemplate');
const UserQuest = require('./UserQuest');
const UserInteractive = require('./UserInteractive'); 

//настройка сязей между таблицами
User.belongsToMany(Character, {  //у пользователя может быть много персонажей
  through: UserCharacter, //персонажи пользователя в этой таблице
  foreignKey: 'user_id', //по ключу
  otherKey: 'character_id',
  as: 'characters'
});

Character.belongsToMany(User, { //персонаж может принадлежать многим пользователям
  through: UserCharacter, 
  foreignKey: 'character_id',
  otherKey: 'user_id',
  as: 'owners'
});

//один ко иногим
User.hasMany(UserCharacter, { foreignKey: 'user_id' });
UserCharacter.belongsTo(User, { foreignKey: 'user_id' });

//один ко иногим (один пользователь - много квестов)
User.hasMany(UserQuest, { foreignKey: 'user_id' });
UserQuest.belongsTo(User, { foreignKey: 'user_id' });

//один ко многим
Character.hasMany(UserCharacter, { foreignKey: 'character_id' });
UserCharacter.belongsTo(Character, { foreignKey: 'character_id' });

//один к одному
User.hasOne(UserInteractive, { foreignKey: 'user_id' }); 
UserInteractive.belongsTo(User, { foreignKey: 'user_id' });

//один ко многим (все квесты пишутся по одному шаблону)
QuestTemplate.hasMany(UserQuest, { foreignKey: 'quest_template_id' });
UserQuest.belongsTo(QuestTemplate, { foreignKey: 'quest_template_id' });


module.exports = {
  User,
  Character,
  UserCharacter,
  QuestTemplate,
  UserQuest,
  UserInteractive 
};