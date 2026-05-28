const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { UserQuest, QuestTemplate } = require('../models');
const sequelize = require('../config/database');
const { Op } = require('sequelize'); 

//маршрут получения квестов (3 из 10 в бд)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    let quests = await UserQuest.findAll({ //ищет сегодняшние квесты
      where: { user_id: req.user.id, date: today }
    });
    
    if (quests.length === 0) { //если новый день
      const allTemplates = await QuestTemplate.findAll();
    
      const shuffled = [...allTemplates]; //загружаем все квесты
      for (let i = shuffled.length - 1; i > 0; i--) { //перемешиваем
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      const selectedTemplates = shuffled.slice(0, 3); //берем первые 3
      
      quests = await UserQuest.bulkCreate( //создаем запись
        selectedTemplates.map(template => ({
          user_id: req.user.id,
          quest_template_id: template.id,
          type: template.type,
          description: template.description,
          required: template.required,
          rewards: template.rewards,
          date: today
        }))
      );
    }
    
    res.json(quests);
  } catch (error) {
    console.error('GET /quests error:', error);
    res.status(500).json({ error: error.message });
  }
});

//маршрут обновления прогресса квеста
router.post('/update', authMiddleware, async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { type, increment = 1 } = req.body; //type - тип квеста, increment - на сколько увеличиваем прогресс
    const today = new Date().toISOString().split('T')[0];
    
    const quest = await UserQuest.findOne({
      where: {
        user_id: req.user.id,
        date: today,
        type: { [Op.like]: `${type}%` },
        completed: false,
        reward_claimed: false
      },
      transaction
    });
    
    if (!quest) {
      await transaction.commit();
      return res.json({ success: true, message: 'Квест не найден или уже выполнен' });
    }
    
    quest.current = Math.min(quest.current + increment, quest.required);
    let rewardGiven = false;
    
    if (quest.current >= quest.required && !quest.completed) { //если квест выполнен
      quest.completed = true;
      quest.reward_claimed = true;
      
      const rewards = quest.rewards;
      await req.user.update({
        gems: req.user.gems + (rewards.gems || 0),
        leveling_materials: req.user.leveling_materials + (rewards.water || 0),
        coins: req.user.coins + (rewards.coins || 0)
      }, { transaction });
      
      rewardGiven = true;
    }
    
    await quest.save({ transaction });
    await transaction.commit();
    
    res.json({
      success: true,
      quest: {
        id: quest.id,
        type: quest.type,
        current: quest.current,
        required: quest.required,
        completed: quest.completed,
        rewardGiven: rewardGiven,
        rewards: quest.rewards
      }
    });
    
  } catch (error) {
    await transaction.rollback();
    console.error('POST /quests/update error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;