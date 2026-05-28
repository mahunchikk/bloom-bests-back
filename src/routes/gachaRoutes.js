const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const gachaController = require('../controllers/gachaController');

router.post('/roll-single', authMiddleware, gachaController.rollSingle);
router.post('/roll-multi', authMiddleware, gachaController.rollMulti);

module.exports = router;