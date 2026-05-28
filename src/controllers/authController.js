//для idex.html
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const { User, Character, UserCharacter } = require('../models');

exports.register = async (req, res) => { //регистрация
  try {
    const { username, email, password } = req.body;

    //общие проверки
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Все поля обязательны' });
    }
    
    if (password.length < 6) {
      return res.status(400).json({ error: 'Пароль минимум 6 символов' });
    }
    
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Неверный формат email' });
    }
    
    const existingUser = await User.findOne({ 
      where: { [Op.or]: [{ email }, { username }] }
    });
    
    if (existingUser) {
      return res.status(400).json({ error: 'Пользователь с таким email или именем уже существует' });
    }

    const user = await User.create({ //создание пользователя в бд
      username,
      email,
      password_hash: password
    });

    //персонажи Дэнди, Хамми и Зефир даются всем пользователям после регистрации
    const dandy = await Character.findOne({ where: { name: 'Дэнди' } });
    
    if (dandy) {
      await UserCharacter.create({
        user_id: user.id,
        character_id: dandy.id,
        level: 1,
        current_hp: dandy.base_hp,
        current_attack: dandy.base_attack,
        current_defense: dandy.base_defense,
      });
    }

    const hum = await Character.findOne({ where: { name: 'Хамми' } });
    
    if (hum) {
      await UserCharacter.create({
        user_id: user.id,
        character_id: hum.id,
        level: 1,
        current_hp: hum.base_hp,
        current_attack: hum.base_attack,
        current_defense: hum.base_defense,
      });
    }

    const za = await Character.findOne({ where: { name: 'Зефир' } });
    
    if (za) {
      await UserCharacter.create({
        user_id: user.id,
        character_id: za.id,
        level: 1,
        current_hp: za.base_hp,
        current_attack: za.base_attack,
        current_defense: za.base_defense,
      });
    }
    const token = jwt.sign( // создание jwt токена для авторизации
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({ //отправка токена клиенту
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        gems: user.gems,
        coins: user.coins,
        leveling_materials: user.leveling_materials
      }
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};


exports.login = async (req, res) => { //вход
  try {
    const { username, password } = req.body;   

    const user = await User.findOne({ where: { username } }); //поиск пользователя осуществляется по имени
    
    if (!user) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }

    const isValid = await user.validatePassword(password); //проверка пароля
    if (!isValid) {
      return res.status(401).json({ error: 'Неверный логин или пароль' });
    }

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        gems: user.gems,
        coins: user.coins,
        leveling_materials: user.leveling_materials
      }
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getProfile = async (req, res) => {
  res.json({ user: req.user }); //заход в профиль на фронте
};