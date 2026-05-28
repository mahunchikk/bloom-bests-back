const gachaService = require('../services/gachaService');

exports.rollSingle = async (req, res) => { //одиночная крутка описание
  try {
    const result = await gachaService.rollSingle(req.user.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

exports.rollMulti = async (req, res) => { //множественная крутка описание
  try {
    const result = await gachaService.rollMulti(req.user.id);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};