const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const { validateRegister, validateLogin, handleValidationErrors } = require('../middleware/validation');
const sequelize = require('../config/database'); 
const { UserInteractive } = require('../models'); 

//маршруты (формат: router.метод(путь, middleware, обработчик))
router.post('/register', validateRegister, handleValidationErrors, authController.register);
router.post('/login', validateLogin, handleValidationErrors, authController.login);
router.get('/profile', authMiddleware, authController.getProfile);

//маршрут для начисления наград
router.post('/add-rewards', authMiddleware, async (req, res) => {
    const transaction = await sequelize.transaction();
    try {
        const { gems = 0, leveling_materials = 0, coins = 0 } = req.body; //находим валюту
        const user = await req.user.constructor.findByPk(req.user.id, { transaction }); //находим пользователя
        
        await user.update({
            gems: user.gems + gems,
            leveling_materials: user.leveling_materials + leveling_materials,
            coins: user.coins + coins
        }, { transaction });
        
        await transaction.commit();
        
        res.json({
            success: true,
            message: 'Награда начислена',
            updatedUser: {
                gems: user.gems + gems,
                leveling_materials: user.leveling_materials + leveling_materials,
                coins: user.coins + coins
            }
        });
    } catch (error) {
        await transaction.rollback();
        console.error('Ошибка начисления награды:', error);
        res.status(500).json({ error: error.message });
    }
});


//маршрут получения состояния интерактивных элементов
router.get('/interactive-state', authMiddleware, async (req, res) => {
  try {
    let state = await UserInteractive.findOne({ where: { user_id: req.user.id } }); //по пользователю находим его инт. элементы
    
    if (!state) { //если пользователь зашел впервые, создается запись, все инт. элементы активны
      state = await UserInteractive.create({ user_id: req.user.id });
    }
    
    res.json({
      cloud_last_claimed: state.cloud_last_claimed,
      scarecrow_last_claimed: state.scarecrow_last_claimed,
      bush_last_claimed: state.bush_last_claimed
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

//маршрут обновления инт. элементов после сбора награды
router.post('/interactive-claim', authMiddleware, async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { type } = req.body; //тип элемента
    const moscowNow = new Date(Date.now() + 3 * 60 * 60 * 1000); //по Москвоскому времени
    const currentHour = moscowNow.getUTCHours(); 
    const currentDate = moscowNow.toISOString().split('T')[0];
    
    let state = await UserInteractive.findOne({ 
      where: { user_id: req.user.id },
      transaction 
    });
    
    if (!state) {
      state = await UserInteractive.create({ user_id: req.user.id }, { transaction });
    }
    
    const updates = {};
    
    switch (type) {
      case 'cloud':
        updates.cloud_last_claimed = currentDate;
        break;
      case 'scarecrow':
        const hourKey = `${currentDate}_${String(currentHour).padStart(2, '0')}`;
        updates.scarecrow_last_claimed = hourKey;
        break;
      case 'bush':
        const starts = [0, 8, 16];
        const periodStart = [...starts].reverse().find(s => currentHour >= s);
        const periodKey = `${currentDate}_${periodStart}`;
        updates.bush_last_claimed = periodKey;
        break;
      default:
        throw new Error('Неизвестный тип');
    }
    
    await state.update(updates, { transaction });
    await transaction.commit();
    
    res.json({ success: true, updated: updates });
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;