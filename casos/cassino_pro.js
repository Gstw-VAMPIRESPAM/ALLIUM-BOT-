const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta, ehDonoOuBot, BUFFS_GLOBAIS, getBonusAtivos } = require('./parser_apostas');
const { comandoRoletaPro } = require('./roleta_pro');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

async function comandoCassinoPro({ sock, from, remetente, msg, comando, args, responder }) {
  if (await comandoRoletaPro({ from, remetente, msg, comando, args, responder })) return true;
  const p = config.prefixo;

  if (comando === 'conceder') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 *Comando exclusivo do Dono do Bot!*');
    const db = lerDb();
    const quotedUser = msg?.message?.extendedTextMessage?.contextInfo?.participant;
    const mentioned = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const alvo = mentioned || quotedUser || remetente;
    if (!db[alvo]) db[alvo] = { nome: 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    const valStr = args.find(a => !a.startsWith('@'));
    const quantia = parseValorAposta(valStr, 1e24);
    if (!quantia || quantia <= 0) return responder('🔱 Use: *' + p + 'conceder @usuario [quantia]* (ex: *500k*, *10b*, *2sx*)');
    db[alvo].sangue = (db[alvo].sangue || 0) + quantia;
    salvarDb(db);
    return sock.sendMessage(from, {
      text: '🔱 *SANGUE CONCEDIDO PELO DONO!*\n👤 *Para:* @' + alvo.split('@')[0] + '\n🩸 *Quantia:* *+' + fmtNum(quantia) + ' 🩸*\n🏦 *Saldo:* *' + fmtNum(db[alvo].sangue) + ' 🩸*',
      mentions: [alvo]
    }, { quoted: msg });
  }

  if (comando === 'buffsorte' || comando === 'buffjackpot') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 *Comando exclusivo do Dono!*');
    const mins = Math.min(180, Math.max(1, parseInt(args[0], 10) || 15));
    const bonus = Math.min(80, Math.max(5, parseInt(args[1], 10) || 25));
    if (comando === 'buffsorte') {
      BUFFS_GLOBAIS.sorteAte = Date.now() + mins * 60000;
      BUFFS_GLOBAIS.sorteBonus = bonus;
      return responder('🍀 *EVENTO GLOBAL DE SORTE!* *+' + bonus + '% de sorte* para todos por *' + mins + ' min*! 🔥');
    }
    BUFFS_GLOBAIS.jackpotAte = Date.now() + mins * 60000;
    BUFFS_GLOBAIS.jackpotBonus = bonus;
    return responder('🎰 *EVENTO GLOBAL DE JACKPOT!* *+' + bonus + '% de chance de Jackpot* para todos por *' + mins + ' min*! 🔥');
  }

  if (['slots', 'slot', 'cniquel'].includes(comando)) {
    const db = lerDb();
    if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    const user = db[remetente];
    const saldo = user.sangue || 0;
    const aposta = parseValorAposta(args[0], saldo);
    if (!aposta || aposta < 10 || aposta > saldo) return responder('🎰 Use: *' + p + 'slots [valor, % ou fração]*');

    const buffs = getBonusAtivos();
    let cJack = 0.08 + (buffs.jackpot / 100);
    let cTrio = 0.22 + (buffs.sorte / 100);
    let cPar = 0.42 + (buffs.sorte / 100);
    if ((user.candelabros || 0) > 0) { user.candelabros -= 1; cJack += 0.14; }
    else if ((user.trevos || 0) > 0) { user.trevos -= 1; cTrio += 0.15; cPar += 0.15; }

    user.sangue -= aposta;
    const roll = Math.random();
    const simb = ['🍒', '🍋', '🍇', '🔔', '💎'];
    let r1, r2, r3, mult = 0, titulo = '💀 *PERDEU!*';

    if (roll < cJack) { r1 = r2 = r3 = '7️⃣'; mult = 12; titulo = '🔥 *JACKPOT SUPREMO (12x)!!*'; }
    else if (roll < cJack + cTrio) { const s = simb[crypto.randomInt(0, 5)]; r1 = r2 = r3 = s; mult = s === '💎' ? 6 : 4; titulo = '🎉 *TRIO PERFEITO (' + mult + 'x)!*'; }
    else if (roll < cJack + cTrio + cPar) { const s = simb[crypto.randomInt(0, 5)]; r1 = s; r2 = s; r3 = '7️⃣'; mult = 2; titulo = '✨ *DUPLA (2x)!*'; }
    else { const emb = [...simb].sort(() => Math.random() - 0.5); r1 = emb[0]; r2 = emb[1]; r3 = emb[2]; }

    if (mult > 0) {
      const premio = Math.floor(aposta * mult);
      user.sangue += premio;
      salvarDb(db);
      return responder('🎰 *SLOTS*\n\n┃ ' + r1 + ' ┃ ' + r2 + ' ┃ ' + r3 + ' ┃\n\n' + titulo + '\n🩸 *Ganhou:* *+' + fmtNum(premio) + ' 🩸*\n🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*');
    }
    salvarDb(db);
    return responder('🎰 *SLOTS*\n\n┃ ' + r1 + ' ┃ ' + r2 + ' ┃ ' + r3 + ' ┃\n\n' + titulo + ' (-*' + fmtNum(aposta) + ' 🩸*)\n🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*');
  }

  return false;
}

module.exports = { comandoCassinoPro };
