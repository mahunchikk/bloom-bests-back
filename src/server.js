//запуск сервера
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sequelize = require('./config/database');
const authRoutes = require('./routes/authRoutes');
const gachaRoutes = require('./routes/gachaRoutes');
const characterRoutes = require('./routes/characterRoutes');
const questRoutes = require('./routes/questRoutes');

const app = express();
app.use(cors());
app.use(express.json());


app.use('/api/quests', questRoutes);

app.use('/api/auth', authRoutes);
app.use('/api/gacha', gachaRoutes);
app.use('/api/characters', characterRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', time: new Date() });
});

const start = async () => {
  try {
    await sequelize.authenticate();  //проверка подключения к бд
    console.log('База данных подключена');
    
    await sequelize.sync({ alter: true }); //проверка подключения таблиц
    console.log('Таблицы синхронизированы');
    
    app.listen(process.env.PORT, () => { //запуск сервера
      console.log(`Сервер запущен на порту ${process.env.PORT}`);
    });
  } catch (error) {
    console.error('Ошибка запуска:', error);
  }
};

start();