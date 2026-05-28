const { User } = require('../models');
const sequelize = require('../config/database');

//статическое количество наград за каждый уровень
const STAGES = [
    { id: 1, rewardGems: 50, rewardCoins: 70, rewardMaterials: 100 },
    { id: 2, rewardGems: 80, rewardCoins: 90, rewardMaterials: 120 },
    { id: 3, rewardGems: 100, rewardCoins: 120, rewardMaterials: 150 },
    { id: 4, rewardGems: 200, rewardCoins: 150, rewardMaterials: 180 },
    { id: 5, rewardGems: 300, rewardCoins: 170, rewardMaterials: 200 }
];

exports.getStages = async (req, res) => { //отправка информации о уровнях на фронт (для map.html)
  try {
    res.json(STAGES);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

//
exports.startBattle = async (req, res) => { //функция начисления наград за бой
  const transaction = await sequelize.transaction();
  try {
    const { stageId, teamIds, isWin } = req.body;
    
    if (!teamIds || teamIds.length !== 3) {
      return res.status(400).json({ error: 'Выберите 3 персонажей для боя' });
    }
    
    const stage = STAGES.find(s => s.id === stageId);
    if (!stage) {
      return res.status(404).json({ error: 'Уровень не найден' });
    }
    
    //за победу полные награды, за поражение 30%
    let rewardGems = isWin ? stage.rewardGems : Math.floor(stage.rewardGems * 0.3); 
    let rewardCoins = isWin ? stage.rewardCoins : Math.floor(stage.rewardCoins * 0.3);
    let rewardMaterials = isWin ? stage.rewardMaterials : Math.floor(stage.rewardMaterials * 0.3);
    
    if (rewardGems > 0 || rewardCoins > 0 || rewardMaterials>0) {
      await req.user.update({  //обновление валюты
        gems: req.user.gems + rewardGems,
        coins: req.user.coins + rewardCoins,
        leveling_materials: req.user.leveling_materials + rewardMaterials
      }, { transaction });
    }
    
    await transaction.commit(); //сохранение обновлений в бд
    
    res.json({ //отправка результата на фронт
      success: true,
      isWin: isWin,
      rewards: { gems: rewardGems, coins: rewardCoins, leveling_materials: rewardMaterials },
      updatedUser: {
        gems: req.user.gems + rewardGems,
        coins: req.user.coins + rewardCoins,
        leveling_materials: req.user.leveling_materials + rewardMaterials
      }
    });
    
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ error: error.message });
  }
};