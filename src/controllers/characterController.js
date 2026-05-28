const { UserCharacter, Character } = require('../models');
const sequelize = require('../config/database');

exports.getUserCharacters = async (req, res) => { //получение всех персонажей пользователя (для book.html)
    try {
        const characters = await UserCharacter.findAll({ //персонажи из бд
            where: { user_id: req.user.id },
            include: [{ model: Character }]
        });

        const result = characters
            .filter(uc => uc.current_hp > 0) 
            .map(uc => uc.toJSON());

        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getAllCharacters = async (req, res) => { //получение всех игровых персонажей
  try {
    const characters = await Character.findAll({
      order: [['id', 'ASC']] //стоят по возрастанию Id 
    });
    res.json(characters);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getCharacterDetails = async (req, res) => { //информация каждого персонажа отдельно
  try {
    const { id } = req.params;
    const character = await UserCharacter.findOne({
      where: { id, user_id: req.user.id },
      include: [{ model: Character }]
    });
    if (!character) {
      return res.status(404).json({ error: 'Персонаж не найден' });
    }
    res.json(character);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

function calcStats(baseCharacter, level, constellation) { //рассчет полей характеристик
  const role = baseCharacter.role || 'attacker';

  //базовый прирост за уровень
  let hpPerLevel      = 20;
  let attackPerLevel  = 4;
  let defensePerLevel = 3;

  //прирост за созвездие
  const hpPerConst      = 50;
  const attackPerConst  = 10;
  const defensePerConst = 8;

  //дополнительные улучшения некоторых характеристик по ролям персонажей
  //атакующий за уровень: +50% атаки, -20% защиты
  if (role === 'attacker') {
    attackPerLevel  = Math.floor(attackPerLevel  * 1.5); //6
    defensePerLevel = Math.floor(defensePerLevel * 0.8); //2
  }
  //защитник за уровень: +50% защиты, -20% атаки
  else if (role === 'defender') {
    defensePerLevel = Math.floor(defensePerLevel * 1.5); //5
    attackPerLevel  = Math.floor(attackPerLevel  * 0.8); //3
  }
  //саппорт за уровень: +50% здоровья
  else if (role === 'support') {
    hpPerLevel = Math.floor(hpPerLevel * 1.5); //30
  }

  return { //перерасчет характеристик
    current_hp:      baseCharacter.base_hp      + (level - 1) * hpPerLevel      + constellation * hpPerConst,
    current_attack:  baseCharacter.base_attack  + (level - 1) * attackPerLevel  + constellation * attackPerConst,
    current_defense: baseCharacter.base_defense + (level - 1) * defensePerLevel + constellation * defensePerConst,
  };
}

exports.upgradeLevel = async (req, res) => { //повышения уровня
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const userChar = await UserCharacter.findOne({
      where: { character_id: id, user_id: req.user.id },
      include: [{ model: Character }],
      transaction
    });

    if (!userChar) {
      await transaction.rollback();
      return res.status(404).json({ error: 'Персонаж не найден' });
    }

    //максимум 100 уровней
    if (userChar.level >= 100) {
      await transaction.rollback();
      return res.status(400).json({ error: 'Максимальный уровень достигнут' });
    }

    const cost = 50 + (userChar.level - 1) * 10; //стоимость повышения уровня
    if (req.user.leveling_materials < cost) {
      await transaction.rollback();
      return res.status(400).json({ error: 'Недостаточно материалов' });
    }

    const newLevel = userChar.level + 1;
    const stats = calcStats(userChar.Character, newLevel, userChar.constellation);

    await userChar.update({ 
      level:           newLevel,
      current_hp:      stats.current_hp,
      current_attack:  stats.current_attack,
      current_defense: stats.current_defense
    }, { transaction });

    await req.user.update({
      leveling_materials: req.user.leveling_materials - cost
    }, { transaction });

    await transaction.commit();

    res.json({
      success:            true,
      level:              newLevel,
      cost,
      remainingMaterials: req.user.leveling_materials - cost,
      current_hp:         stats.current_hp,
      current_attack:     stats.current_attack,
      current_defense:    stats.current_defense
    });
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ error: error.message });
  }
};


exports.upgradeSkill = async (req, res) => { //повышение уровня способности
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const userChar = await UserCharacter.findOne({
      where: { character_id: id, user_id: req.user.id },
      transaction
    });

    if (!userChar) {
      await transaction.rollback();
      return res.status(404).json({ error: 'Персонаж не найден' });
    }

    if (userChar.skill_level >= 100) {
      await transaction.rollback();
      return res.status(400).json({ error: 'Максимальный уровень способности достигнут' });
    }

    const cost = 30 + (userChar.skill_level - 1) * 8;
    if (req.user.coins < cost) {
      await transaction.rollback();
      return res.status(400).json({ error: 'Недостаточно монет' });
    }

    await userChar.update({ skill_level: userChar.skill_level + 1 }, { transaction });
    await req.user.update({ coins: req.user.coins - cost }, { transaction });

    await transaction.commit();

    res.json({
      success:        true,
      skill_level:    userChar.skill_level,
      cost,
      remainingCoins: req.user.coins - cost
    });
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ error: error.message });
  }
};

exports.addQuestRewards = async (req, res) => { //начисление наград за квесты
  const transaction = await sequelize.transaction();
  try {
    const { gems = 0, leveling_materials = 0, coins = 0 } = req.body;

    if (gems === 0 && leveling_materials === 0 && coins === 0) {
      await transaction.rollback();
      return res.status(400).json({ error: 'Нет награды для начисления' });
    }

    await req.user.update({
      gems:               req.user.gems               + gems,
      leveling_materials: req.user.leveling_materials + leveling_materials,
      coins:              req.user.coins              + coins
    }, { transaction });

    await transaction.commit();

    res.json({
      success: true,
      message: 'Награда за квест начислена',
      rewards: { gems, leveling_materials, coins },
      updatedUser: {
        gems:               req.user.gems               + gems,
        leveling_materials: req.user.leveling_materials + leveling_materials,
        coins:              req.user.coins              + coins
      }
    });
  } catch (error) {
    await transaction.rollback();
    console.error('Ошибка начисления награды за квест:', error);
    res.status(500).json({ error: error.message });
  }
};

//экспорт для использования в gachaService.js
exports.calcStats = calcStats;