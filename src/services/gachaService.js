const { Character, User, UserCharacter } = require('../models');
const sequelize = require('../config/database');
const { calcStats } = require('../controllers/characterController');

class GachaService {
  constructor() {
    this.rates = { //вероятности выпадения
      coins:      0.55, //звезда 55%
      water:      0.30, //капля 30%
      //логика соулстонов: 20 соулстонов = персонаж, либо созвездие на него;
      //созвездие получается, когда персонаж падает повторно, либо через соулстоны, маскимум 5
      soul_stone: 0.12, //соулстоны 12%
      character:  0.03  //персонажи 3%
    };

    this.characterRates = {//вероятности выпадения внутри персонажей
      common:    0.80, //2,4% 
      epic:      0.15, //0,45%
      legendary: 0.05  //0,15% 
    };

    this.soulStoneRange  = { min: 1, max: 5 };
    this.resourceRange   = { min: 50, max: 100 };
    this.pityThreshold   = 50; //каждые 50 круток от последнего персонажа юудет падать персонаж гарантированно
    this.maxConstellation = 5;
  }

  async _rollRarity() { //выюор редкости персонажа
    const roll = Math.random();
    let cumulative = 0;
    for (const [rarity, rate] of Object.entries(this.characterRates)) {
      cumulative += rate;
      if (roll <= cumulative) return rarity;
    }
    return 'common';
  }

  async getRandomCharacter(transaction) { //выбор персонажа
    const rarity     = await this._rollRarity();
    const characters = await Character.findAll({ where: { rarity }, transaction });
    if (!characters.length) { //при ошибке отдаем Дэнди
      const fallback = await Character.findOne({ where: { rarity: 'common' }, transaction });
      return fallback?.toJSON() || { id: 1, name: 'Дэнди', rarity: 'common' };
    }
    return characters[Math.floor(Math.random() * characters.length)].toJSON(); //возврат случайного персонажа выпавшей редкости
  }

  async getRandomCharacterForSoulStone(transaction) {
    return this.getRandomCharacter(transaction);
  }


  async processSoulStone(userId, character, amount, transaction) { //обработка соулстонов
    let userChar = await UserCharacter.findOne({
        where: { user_id: userId, character_id: character.id },
        transaction
    }); //поиск записи в бд о персонаже у данного пользователя

    if (userChar && userChar.constellation >= this.maxConstellation) { //если уже есть персонаж и максимум созвездий
        return {
            type:                    'soul_stone_ignored',
            amount,
            characterName:           character.name,
            characterId:             character.id,
            characterSplashArt:      character.splash_art_url || 'images/default_icon.png',
            characterRarity:         character.rarity,
            maxConstellationReached: true
        };
    }

    const baseCharacter = await Character.findByPk(character.id, { transaction });

    const currentStones = userChar ? (userChar.soul_stones) : 0;
    let remainingStones = currentStones + amount;

    let isNewCharacter     = false;
    let newConstellation   = false;
    let constellationAdded = 0;

    if (remainingStones < 20) { //если все еще не 20 соулстонов, то просто обновляем количество
        if (userChar) {
            await userChar.update({ soul_stones: remainingStones }, { transaction }); //обновляем
        } else {
            await UserCharacter.create({ //либо если обновлять нечего, то создаем запись
                user_id:         userId,
                character_id:    character.id,
                level:           1,
                skill_level:     1,
                constellation:   0,
                soul_stones:     remainingStones,
                current_hp:      0,
                current_attack:  0,
                current_defense: 0,
                current_speed:   0
            }, { transaction });
        }

        return {
            type:            'soul_stone',
            amount,
            characterName:   character.name,
            characterId:     character.id,
            characterSplashArt: character.splash_art_url || 'images/default_icon.png',
            characterRarity: character.rarity,
            isNewCharacter:  false,
            newConstellation: false,
            constellationLevel: 0,
            remainingStones
        };
    }

    while (remainingStones >= 20) { //если соулстонов больше 20, то получаем персонажа или созвездие
        userChar = await UserCharacter.findOne({
            where: { user_id: userId, character_id: character.id },
            transaction
        });

        if (userChar && userChar.constellation >= this.maxConstellation) { //если уже максимум, то выход
            remainingStones = 0;
            break;
        }

        remainingStones -= 20;

        if (!userChar || userChar.current_hp === 0) { //если персонаж впервые получен
            const stats = calcStats(baseCharacter, 1, 0);

            if (!userChar) {
                await UserCharacter.create({
                    user_id:         userId,
                    character_id:    character.id,
                    level:           1,
                    skill_level:     1,
                    constellation:   0,
                    soul_stones:     remainingStones,
                    current_hp:      stats.current_hp,
                    current_attack:  stats.current_attack,
                    current_defense: stats.current_defense,
                    current_speed:   baseCharacter.base_speed
                }, { transaction });
            } else {
                await userChar.update({
                    current_hp:      stats.current_hp,
                    current_attack:  stats.current_attack,
                    current_defense: stats.current_defense,
                    current_speed:   baseCharacter.base_speed,
                    soul_stones:     remainingStones
                }, { transaction });
            }

            isNewCharacter = true;

        } else { //персонаж уже был
            const newConstellationLevel = userChar.constellation + 1; //+созвездие
            const stats = calcStats(baseCharacter, userChar.level, newConstellationLevel); //новые характеристики

            await userChar.update({
                constellation:   newConstellationLevel,
                current_hp:      stats.current_hp,
                current_attack:  stats.current_attack,
                current_defense: stats.current_defense,
                soul_stones:     remainingStones
            }, { transaction });

            newConstellation   = true;
            constellationAdded = newConstellationLevel;
        }
    }

    if (!isNewCharacter && !newConstellation) { //ничего не менялось, но есть соулстоны
        userChar = await UserCharacter.findOne({
            where: { user_id: userId, character_id: character.id },
            transaction
        });
        if (userChar && userChar.soul_stones !== remainingStones) {
            await userChar.update({ soul_stones: remainingStones }, { transaction });
        }
    }

    return { //результат обработки соулстонов
        type:            'soul_stone',
        amount,
        characterName:   character.name,
        characterId:     character.id,
        characterSplashArt: character.splash_art_url || 'images/default_icon.png',
        characterRarity: character.rarity,
        isNewCharacter,
        newConstellation,
        constellationLevel: constellationAdded,
        remainingStones
    };
}

  async processCharacter(userId, character, transaction) { //обработка персонажа
    let userChar = await UserCharacter.findOne({
      where: { user_id: userId, character_id: character.id },
      transaction
    }); //ищем запись

    const baseCharacter = await Character.findByPk(character.id, { transaction }); //базовые характеристики

    if (userChar) { //персонаж уже есть
      if (userChar.constellation >= this.maxConstellation) { //дотсигнут максимум созвездий
        return {
          type: 'max_reached',
          character: {
            id: character.id, name: character.name,
            rarity: character.rarity, splash_art_url: character.splash_art_url
          }
        };
      }

      const newConstellationLevel = userChar.constellation + 1; //+созвездие

      const stats = calcStats(baseCharacter, userChar.level, newConstellationLevel); //новые характеристики

      await userChar.update({
        constellation:   newConstellationLevel,
        current_hp:      stats.current_hp,
        current_attack:  stats.current_attack,
        current_defense: stats.current_defense
      }, { transaction });

      return {
        type: 'constellation',
        character: {
          id: character.id, name: character.name,
          rarity: character.rarity, splash_art_url: character.splash_art_url
        },
        newConstellationLevel
      };

    } else { //персонаж новый
      const stats = calcStats(baseCharacter, 1, 0);

      await UserCharacter.create({
        user_id:         userId,
        character_id:    character.id,
        level:           1,
        skill_level:     1,
        constellation:   0,
        soul_stones:     0,
        current_hp:      stats.current_hp,
        current_attack:  stats.current_attack,
        current_defense: stats.current_defense,
        current_speed:   baseCharacter.base_speed
      }, { transaction });

      return {
        type: 'new_character',
        character: {
          id: character.id, name: character.name,
          rarity: character.rarity, splash_art_url: character.splash_art_url
        }
      };
    }
  }

  async generateReward(userId, pityCounter, transaction) { //генерация результата
    if (pityCounter >= this.pityThreshold - 1) { //проверка гаранта
      const character = await this.getRandomCharacter(transaction);
      return { type: 'character', character, isGuaranteed: true };
    }

    const roll = Math.random();
    let cumulative = 0;

    if (roll < this.rates.coins) { //выпала звезда?
      const amount = Math.floor(Math.random() * (this.resourceRange.max - this.resourceRange.min + 1) + this.resourceRange.min);
      return { type: 'coins', amount };
    }

    cumulative += this.rates.coins;
    if (roll < cumulative + this.rates.water) { //выпала вода?
      const amount = Math.floor(Math.random() * (this.resourceRange.max - this.resourceRange.min + 1) + this.resourceRange.min);
      return { type: 'water', amount };
    }

    cumulative += this.rates.water;
    if (roll < cumulative + this.rates.soul_stone) { //выпали соулстоны?
      const amount    = Math.floor(Math.random() * (this.soulStoneRange.max - this.soulStoneRange.min + 1) + this.soulStoneRange.min);
      const character = await this.getRandomCharacterForSoulStone(transaction);
      return { type: 'soul_stone', amount, character };
    }

    const character = await this.getRandomCharacter(transaction); //если не все прошлое, то персонаж
    return { type: 'character', character };
  }

  async rollSingle(userId) { //одиночная крутка
    const transaction = await sequelize.transaction();

    try {
      const user     = await User.findByPk(userId, { transaction }); //находим пользователя
      const gemsCost = 100;

      if (user.gems < gemsCost) throw new Error('Недостаточно гемов'); //хватает семечек?

      const pityCounter = user.gacha_pity || 0;
      const reward      = await this.generateReward(userId, pityCounter, transaction); //генерация результата

      let finalReward = { ...reward };

      if (reward.type === 'character') { //если персонаж, то processCharacter
        const result = await this.processCharacter(userId, reward.character, transaction);
        finalReward = { ...finalReward, ...result };
      } else if (reward.type === 'soul_stone') { //если соулы, то processSoulStone
        const result = await this.processSoulStone(userId, reward.character, reward.amount, transaction);
        finalReward = { ...finalReward, ...result };
      } else if (reward.type === 'coins') {
        await user.update({ coins: user.coins + reward.amount }, { transaction });
      } else if (reward.type === 'water') {
        await user.update({ leveling_materials: user.leveling_materials + reward.amount }, { transaction });
      }

      const newPityCounter = (reward.type === 'character') ? 0 : pityCounter + 1; //пересчет гаранта

      await user.update({
        gems:        user.gems - gemsCost,
        gacha_pity:  newPityCounter
      }, { transaction });

      await transaction.commit();

      let animationType = 'gacha1.json';
      const rewardType = finalReward.type;

      //выбор анимации выпадения: для звезд и воды - gacha1.json, для легендарных персонажей - gacha3.json, для остального gacha2.json
      if (rewardType === 'new_character' || rewardType === 'constellation' || rewardType === 'max_reached') {
        animationType = finalReward.character?.rarity === 'legendary' ? 'gacha3.json' : 'gacha2.json';
      }

      return {
        success:       true,
        reward:        finalReward,
        animationType,
        remainingGems: user.gems - gemsCost,
        newPity:       newPityCounter
      };

    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  }

  async rollMulti(userId) { //множественная крутка
    const results  = [];
    let bestRarity = null;

    for (let i = 0; i < 10; i++) {
        try {
            const result = await this.rollSingle(userId);
            results.push(result);

            const rewardType = result.reward?.type;

            //определяем анимацию по самому крутому из всего выпавшего
            if (rewardType === 'new_character' || rewardType === 'constellation' || rewardType === 'max_reached') {
                const rarity = result.reward?.character?.rarity;
                if (rarity === 'legendary') bestRarity = 'legendary';
                else if (rarity === 'epic' && bestRarity !== 'legendary') bestRarity = 'epic';
            }

        } catch (error) {
            console.error(`Ошибка на ${i + 1} крутке:`, error.message);
            break;
        }
    }

    let animationType = 'gacha1.json';
    if (bestRarity === 'legendary') animationType = 'gacha3.json';
    else if (bestRarity === 'epic')  animationType = 'gacha2.json';

    return {
        success:    true,
        rewards:    results,
        animationType,
        totalSpins: results.length
    };
}
}

module.exports = new GachaService();