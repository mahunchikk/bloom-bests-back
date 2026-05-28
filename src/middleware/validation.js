const { body, validationResult } = require('express-validator');

//проверка корректности данных при регистрации
const validateRegister = [ 
  body('username')
    .isLength({ min: 3, max: 30 })
    .withMessage('Имя должно быть от 3 до 30 символов')
    .isAlphanumeric()
    .withMessage('Только буквы и цифры'),
  body('email').isEmail().withMessage('Некорректный email'),
  body('password')
    .isLength({ min: 6, max: 100 })
    .withMessage('Пароль минимум 6 символов, максимум 100')
];

//проверка корректности данных при входе
const validateLogin = [
  body('username').notEmpty().withMessage('Логин обязателен'),
  body('password').notEmpty().withMessage('Пароль обязателен')
];

const handleValidationErrors = (req, res, next) => { //обработка ошибок
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() }); //отправка ошибки клиенту
  }
  next();
};

module.exports = {
  validateRegister,
  validateLogin,
  handleValidationErrors
};