const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta, BUFFS_GLOBAIS, getBonusAtivos, ehDonoOuBot } = require('./parser_apostas');
const { comandoRoletaPro } = require('./roleta_pro');
const caminhoDb = './dados/usuarios.json';


function rodapeStats(user) {
  return '\n📊 *SEQUÊNCIA ATUAL:*' +
    '\n   🔥 Vitórias: *' + (user.vitoriasSeguidas || 0) + 'x*' +
    '\n   💀 Derrotas: *' + (user.derrotasSeguidas || 0) + 'x*' +
    '\n   🎰 Jackpots: *' + (user.jackpotsSeguidos || 0) + 'x*' +
    '\n🏦 *Saldo:* *' + fmtNum(user.sangue || 0) + ' 🩸*';
}

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }


function registrarResultadoJogo(user, { venceu, jackpot }) {
  user.totalApostas = Number(user.totalApostas || 0) + 1;
  if (!venceu) {
    user.vitoriasSeguidas = 0;
    user.jackpotsSeguidos = 0;
    user.derrotasSeguidas = Number(user.derrotasSeguidas || 0) + 1;
    if (user.derrotasSeguidas > Number(user.maxDerrotasSeguidas || 0)) {
      user.maxDerrotasSeguidas = user.derrotasSeguidas;
    }
    return;
  }
  user.derrotasSeguidas = 0;
  if (jackpot) {
    user.vitoriasSeguidas = 0;
    user.jackpotsSeguidos = Number(user.jackpotsSeguidos || 0) + 1;
    user.totalJackpots = Number(user.totalJackpots || 0) + 1;
    if (user.jackpotsSeguidos > Number(user.maxJackpotsSeguidos || 0)) {
      user.maxJackpotsSeguidos = user.jackpotsSeguidos;
    }
  } else {
    user.jackpotsSeguidos = 0;
    user.vitoriasSeguidas = Number(user.vitoriasSeguidas || 0) + 1;
    if (user.vitoriasSeguidas > Number(user.maxVitoriasSeguidas || 0)) {
      user.maxVitoriasSeguidas = user.vitoriasSeguidas;
    }
  }
}

async function comandoCassinoPro({ sock, from, remetente, msg, comando, args, responder }) {
  if (await comandoRoletaPro({ from, remetente, msg, comando, args, responder })) return true;
  const p = config.prefixo;

  if (comando === 'conceder' || comando === 'remover') {
    if (!ehDonoOuBot(msg, remetente)) {
      return responder('🔱 *Acesso Negado!* Apenas o Dono ou o próprio Bot pode usar este comando.');
    }
    const db = lerDb();
    const quotedUser = msg?.message?.extendedTextMessage?.contextInfo?.participant;
    const mentioned = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const alvo = mentioned || quotedUser || remetente;
    if (!db[alvo]) db[alvo] = { nome: 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };

    const valStr = args.find(a => !a.startsWith('@'));
    const saldoAlvo = db[alvo].sangue || 0;
    const quantia = comando === 'remover'
      ? parseValorAposta(valStr, saldoAlvo)
      : parseValorAposta(valStr, 1e24);

    if (!quantia || quantia <= 0) {
      return responder('🔱 Use: *' + p + comando + ' @usuario [quantia, %, fração ou tudo]*');
    }

    if (comando === 'conceder') {
      db[alvo].sangue = saldoAlvo + quantia;
      salvarDb(db);
      return sock.sendMessage(from, {
        text: '🔱 *SANGUE CONCEDIDO!*\n👤 *Para:* @' + alvo.split('@')[0] + '\n🩸 *Quantia:* *+' + fmtNum(quantia) + ' 🩸*\n🏦 *Saldo:* *' + fmtNum(db[alvo].sangue) + ' 🩸*',
        mentions: [alvo]
      }, { quoted: msg });
    } else {
      const removido = Math.min(saldoAlvo, quantia);
      db[alvo].sangue = Math.max(0, saldoAlvo - removido);
      salvarDb(db);
      return sock.sendMessage(from, {
        text: '🔱 *SANGUE REMOVIDO PELO DONO!*\n👤 *Alvo:* @' + alvo.split('@')[0] + '\n🩸 *Removido:* *-' + fmtNum(removido) + ' 🩸*\n🏦 *Saldo restante:* *' + fmtNum(db[alvo].sangue) + ' 🩸*',
        mentions: [alvo]
      }, { quoted: msg });
    }
  }

    if (comando === 'buffsorte' || comando === 'buffjackpot') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Comando exclusivo do Dono!');
    const mins = Math.max(1, Math.min(180, parseInt(args[0], 10) || 10));
    const pct = Math.max(1, Math.min(100, parseInt(String(args[1] || '25').replace('%', ''), 10) || 25));
    const durMs = mins * 60000;

    if (comando === 'buffsorte') {
      BUFFS_GLOBAIS.sorte = { pct, expira: Date.now() + durMs };
      if (global._tmBuffSorte) clearTimeout(global._tmBuffSorte);
      global._tmBuffSorte = setTimeout(() => {
        sock.sendMessage(from, { text: '⏰🍀 *O Evento Global de Sorte (+' + pct + '%) encerrou!*' }).catch(() => {});
      }, durMs);
      return responder('🍀 *EVENTO GLOBAL DE SORTE!* +' + pct + '% por ' + mins + ' min!');
    }

    BUFFS_GLOBAIS.jackpot = { pct, expira: Date.now() + durMs };
    if (global._tmBuffJackpot) clearTimeout(global._tmBuffJackpot);
    global._tmBuffJackpot = setTimeout(() => {
      sock.sendMessage(from, { text: '⏰🎰 *O Evento Global de Jackpot (+' + pct + '%) encerrou!*' }).catch(() => {});
    }, durMs);
    return responder('🎰 *EVENTO GLOBAL DE JACKPOT!* +' + pct + '% por ' + mins + ' min!');
  }

  if (comando === 'apostar') {
    const db = lerDb();
    if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');
    const user = db[remetente];
    const saldo = user.sangue || 0;
    const aposta = parseValorAposta(args[0], saldo);
    if (!aposta || aposta < 1 || aposta > saldo) {
      return responder('🎲 Use: *' + p + 'apostar [valor, %, ½, ¾ ou tudo]* (Saldo: *' + fmtNum(saldo) + ' 🩸*)');
    }
    const buffs = getBonusAtivos();
    const roll = Math.random() * 100;
    const numSorteado = Math.max(1, Math.min(100, Math.round(roll)));
    const limJack = 3 + (buffs.jackpot * 0.25);
    const limWin = 42 + (buffs.sorte * 0.4);

    if (roll < limJack) {
      const lucro = aposta * 6;
      user.sangue += lucro;
      user.totalApostas = (user.totalApostas || 0) + 1; user.derrotasSeguidas = 0; user.vitoriasSeguidas = 0; user.jackpotsSeguidos = (user.jackpotsSeguidos || 0) + 1; user.totalJackpots = (user.totalJackpots || 0) + 1;
      salvarDb(db);
      return responder('🔥 *JACKPOT CARMESIM (7x)!* (Sorte: ' + numSorteado + '/100)\nGanhou *+' + fmtNum(lucro) + ' 🩸*! (Jackpots seguidos: ' + user.jackpotsSeguidos + 'x)\nSaldo: *' + fmtNum(user.sangue) + ' 🩸*');
    } else if (roll < limWin) {
      const lucro = aposta;
      user.sangue += lucro;
      user.totalApostas = (user.totalApostas || 0) + 1; user.derrotasSeguidas = 0; user.jackpotsSeguidos = 0; user.vitoriasSeguidas = (user.vitoriasSeguidas || 0) + 1;
      salvarDb(db);
      return responder('🎰 *VENCEU (2x)!* (Sorte: ' + numSorteado + '/100)\nGanhou *+' + fmtNum(lucro) + ' 🩸*! (Vitórias seguidas: ' + user.vitoriasSeguidas + 'x)\nSaldo: *' + fmtNum(user.sangue) + ' 🩸*');
    } else {
      user.sangue -= aposta;
      salvarDb(db);
      return responder('💀 *PERDEU!* (Sorte: ' + numSorteado + '/100)\nPerdeu *-' + fmtNum(aposta) + ' 🩸* (Derrotas seguidas: ' + user.derrotasSeguidas + 'x)\nSaldo: *' + fmtNum(user.sangue) + ' 🩸*');
    }
  }

  if (comando === 'doar' || comando === 'transferir') {
    const db = lerDb();
    const user = db[remetente];
    if (!user) return responder('❌ Crie seu perfil primeiro!');
    const quotedUser = msg?.message?.extendedTextMessage?.contextInfo?.participant;
    const mentioned = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const alvo = mentioned || quotedUser;
    if (!alvo || alvo === remetente || !db[alvo]) return responder('🤝 Marque um jogador registrado! Ex: *' + p + 'doar @u 50%* ou *' + p + 'doar @u 1/2*');
    const valStr = args.find(a => !a.startsWith('@'));
    const quantia = parseValorAposta(valStr, user.sangue || 0);
    if (!quantia || quantia < 1 || quantia > (user.sangue || 0)) {
      return responder('❌ Valor inválido! Seu saldo: *' + fmtNum(user.sangue || 0) + ' 🩸*');
    }
    user.sangue -= quantia;
    db[alvo].sangue = (db[alvo].sangue || 0) + quantia;
    salvarDb(db);
    return sock.sendMessage(from, {
      text: '🤝 *TRANSFERÊNCIA REALIZADA!*\n👤 *Para:* @' + alvo.split('@')[0] + '\n🩸 *Valor:* *' + fmtNum(quantia) + ' 🩸*\n🏦 *Seu saldo:* *' + fmtNum(user.sangue) + ' 🩸*',
      mentions: [alvo]
    }, { quoted: msg });
  }

  if (['slots', 'slot', 'cniquel'].includes(comando)) {
    const db = lerDb();
    if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');
    const user = db[remetente];
    const saldo = user.sangue || 0;
    const aposta = parseValorAposta(args[0], saldo);
    if (!aposta || aposta < 1 || aposta > saldo) return responder('🎰 Use: *' + p + 'slots [valor, %, ½, ¾ ou tudo]*');

    const buffs = getBonusAtivos();
    let cSupremo = 0.004 + (buffs.jackpot / 800); // 0.4% base (25x)
    let cJack = 0.015 + (buffs.jackpot / 400);    // 1.5% base (10x)
    let cTrio = 0.05 + (buffs.sorte / 300);       // 5% base (3x / 4.5x)
    let cPar = 0.11 + (buffs.sorte / 220);        // 11% base (1.3x)
    if ((user.candelabros || 0) > 0) { user.candelabros -= 1; cSupremo += 0.01; cJack += 0.03; }
    else if ((user.trevos || 0) > 0) { user.trevos -= 1; cTrio += 0.05; cPar += 0.07; }

    user.sangue -= aposta;
    const roll = Math.random();
    const simb = ['🍒', '🍋', '🍇', '🔔', '💎'];
    let r1, r2, r3, mult = 0, titulo = '💀 *PERDEU!*', ehJackpot = false;

    if (roll < cSupremo) { r1 = r2 = r3 = '👑'; mult = 25; ehJackpot = true; titulo = '🌌 *JACKPOT SUPREMO (25x)!!*'; }
    else if (roll < cSupremo + cJack) { r1 = r2 = r3 = '7️⃣'; mult = 10; ehJackpot = true; titulo = '🔥 *JACKPOT (10x)!!*'; }
    else if (roll < cSupremo + cJack + cTrio) { const s = simb[crypto.randomInt(0, 5)]; r1 = r2 = r3 = s; mult = s === '💎' ? 4.5 : 3; titulo = '🎉 *TRIO (' + mult + 'x)!*'; }
    else if (roll < cSupremo + cJack + cTrio + cPar) { const s = simb[crypto.randomInt(0, 5)]; r1 = s; r2 = s; r3 = '7️⃣'; mult = 1.3; titulo = '✨ *DUPLA (1.3x)!*'; }
    else { const emb = [...simb].sort(() => Math.random() - 0.5); r1 = emb[0]; r2 = emb[1]; r3 = emb[2]; }

    if (mult > 0) {
      const premio = Math.floor(aposta * mult);
      user.sangue += premio;
      registrarResultadoJogo(user, { venceu: true, jackpot: ehJackpot });
      salvarDb(db);
      return responder('🎰 *SLOTS*\n\n┃ ' + r1 + ' ┃ ' + r2 + ' ┃ ' + r3 + ' ┃\n\n' + titulo + '\n🩸 *Retorno:* *+' + fmtNum(premio) + ' 🩸*\n🔥 *Vitórias:* ' + user.vitoriasSeguidas + 'x | 🎰 *Jackpots:* ' + user.jackpotsSeguidos + 'x\n🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*');
    }
    user.totalApostas = (user.totalApostas || 0) + 1; user.vitoriasSeguidas = 0; user.jackpotsSeguidos = 0; user.derrotasSeguidas = (user.derrotasSeguidas || 0) + 1;
    salvarDb(db);
    return responder('🎰 *SLOTS*\n\n┃ ' + r1 + ' ┃ ' + r2 + ' ┃ ' + r3 + ' ┃\n\n' + titulo + ' (-*' + fmtNum(aposta) + ' 🩸*)\n💀 *Derrotas seguidas:* ' + user.derrotasSeguidas + 'x\n🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*');
  }

  return false;
}

module.exports = { comandoCassinoPro };
