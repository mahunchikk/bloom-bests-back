const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const characterController = require('../controllers/characterController');
const battleController = require('../controllers/battleController');

//маршруты
router.get('/all', authMiddleware, characterController.getAllCharacters);
router.get('/', authMiddleware, characterController.getUserCharacters);
router.get('/stages', authMiddleware, battleController.getStages);
router.post('/battle', authMiddleware, battleController.startBattle);
router.get('/:id', authMiddleware, characterController.getCharacterDetails);
router.post('/upgrade-level/:id', authMiddleware, characterController.upgradeLevel);
router.post('/upgrade-skill/:id', authMiddleware, characterController.upgradeSkill);
router.post('/add-quest-rewards', authMiddleware, characterController.addQuestRewards);

module.exports = router;