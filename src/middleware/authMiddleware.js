const jwt = require('jsonwebtoken');
const { User } = require('../models');

module.exports = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', ''); //передача токена
    if (!token) throw new Error();
 
    const decoded = jwt.verify(token, process.env.JWT_SECRET); //расшифровка
    const user = await User.findByPk(decoded.userId); //поиск пользователя в бд по токену
    if (!user) throw new Error();

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Пожалуйста, авторизуйтесь' });
  }
};