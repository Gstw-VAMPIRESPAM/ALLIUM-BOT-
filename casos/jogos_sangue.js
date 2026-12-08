const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { checarConquistas } = require('./economia');
const caminhoDb = './dados/usuarios.json';

function lerDb() {
  if (!fs.existsSync(caminhoDb)) fs.writeFileSync(caminhoDb, JSON.stringify({}));
  return JSON.parse(fs.readFileSync(caminhoDb));
}

function salvarDb(db) {
  fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2));
}

function garantirUser(db, id, nome) {
  if (!db[id]) {
    db[id] = {
      nome: nome || 'Vampiro',
      sangue: 150,
      xp: 0,
      nivel: 1,
      titulo: 'Recém-Transformado',
      titulosObtidos: [],
      entradaGrupo: Date.now()
    };
  }
  return db[id];
}

async function comandosJogosSangue(sock, msg, comando, args, from, remetente, nomeUsuario, responder, reagir) {
  const cmds = ['saldo', 'sangue', 'carteira', 'caraoucoroa', 'dadoaposta', 'apostadado', 'slots', 'cassino', 'cniquel'];
  if (!cmds.includes(comando)) return false;

  const p = config.prefixo;
  const db = lerDb();
  const user = garantirUser(db, remetente, nomeUsuario);

  if (comando === 'saldo' || comando === 'sangue' || comando === 'carteira') {
    await reagir('🩸');
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;

    if (alvo && alvo !== remetente && db[alvo]) {
      const uAlvo = db[alvo];
      return sock.sendMessage(from, {
        text: '🩸 *CARTEIRA DE @' + alvo.split('@')[0] + '*\n\n' +
          '💰 *Saldo:* ' + (uAlvo.sangue || 0) + ' 🩸\n' +
          '⭐ *Nível:* ' + (uAlvo.nivel || 1) + ' | 🎖️ *Título:* ' + (uAlvo.titulo || 'Recém-Transformado'),
        mentions: [alvo]
      }, { quoted: msg });
    }

    salvarDb(db);
    return responder(
      '🩸 *SUA CARTEIRA DE SANGUE*\n\n' +
      '💰 *Saldo:* ' + user.sangue + ' 🩸\n' +
      '⭐ *Nível:* ' + user.nivel + ' | 🎖️ *Título:* ' + (user.titulo || 'Recém-Transformado') + '\n' +
      '🎒 *Bolsa:* ' + (user.escudo || 0) + '🛡️ | ' + (user.cruzes || 0) + '✝️ | ' + (user.capas || 0) + '🧥\n\n' +
      '🎲 *Jogos disponíveis:*\n' +
      '• *' + p + 'apostar [valor]* (2x ou 7x)\n' +
      '• *' + p + 'caraoucoroa [cara/coroa] [valor]* (2x)\n' +
      '• *' + p + 'dadoaposta [1-6] [valor]* (5x)\n' +
      '• *' + p + 'slots [valor]* (até 10x)\n' +
      '• *' + p + 'apostacasada @u [valor]* (Duelo PvP)'
    );
  }

  if (user.seladoAte && Date.now() < user.seladoAte) {
    const segs = Math.ceil((user.seladoAte - Date.now()) / 1000);
    await reagir('✝️');
    return responder('✝️ *VOCÊ ESTÁ SELADO POR UMA CRUZ!* Aguarde *' + segs + 's* para apostar.');
  }

  if (comando === 'caraoucoroa') {
    const lado = (args[0] || '').toLowerCase();
    const valor = parseInt(args[1]);
    if (!['cara', 'coroa'].includes(lado) || !valor || valor < 10) {
      return responder('🪙 Use: *' + p + 'caraoucoroa cara 100* ou *' + p + 'caraoucoroa coroa 100* (mínimo 10 🩸).');
    }
    if (user.sangue < valor) return responder('🩸 Sangue insuficiente! Você tem *' + user.sangue + ' 🩸*.');

    await reagir('🪙');
    const resultado = crypto.randomInt(0, 2) === 0 ? 'cara' : 'coroa';
    if (lado === resultado) {
      user.sangue += valor;
      user.vitoriasSeguidas = (user.vitoriasSeguidas || 0) + 1;
      user.derrotasSeguidas = 0;
      const conq = checarConquistas(user);
      salvarDb(db);
      return responder('🪙 Deu *' + resultado.toUpperCase() + '*! 🎉 Você dobrou e ganhou *+' + valor + ' 🩸*!\n💰 Saldo: *' + user.sangue + ' 🩸*' + conq);
    } else {
      user.sangue -= valor;
      user.vitoriasSeguidas = 0;
      user.derrotasSeguidas = (user.derrotasSeguidas || 0) + 1;
      if (user.sangue === 0) user.vezesZerado = (user.vezesZerado || 0) + 1;
      const conq = checarConquistas(user);
      salvarDb(db);
      return responder('🪙 Deu *' + resultado.toUpperCase() + '*! 💀 Você perdeu *-' + valor + ' 🩸*.\n💰 Saldo: *' + user.sangue + ' 🩸*' + conq);
    }
  }

  if (comando === 'dadoaposta' || comando === 'apostadado') {
    const num = parseInt(args[0]);
    const valor = parseInt(args[1]);
    if (!num || num < 1 || num > 6 || !valor || valor < 10) {
      return responder('🎲 Escolha um número de *1 a 6* e o valor! Ex: *' + p + 'dadoaposta 4 100* (paga 5x!).');
    }
    if (user.sangue < valor) return responder('🩸 Sangue insuficiente! Você tem *' + user.sangue + ' 🩸*.');

    await reagir('🎲');
    const caiu = crypto.randomInt(1, 7);
    if (num === caiu) {
      const premio = valor * 4;
      user.sangue += premio;
      user.vitoriasSeguidas = (user.vitoriasSeguidas || 0) + 1;
      user.derrotasSeguidas = 0;
      const conq = checarConquistas(user);
      salvarDb(db);
      return responder('🎲 O dado caiu no *' + caiu + '*! 🔥 *ACERTOU EM CHEIO (5x)!* Ganhou *+' + premio + ' 🩸*!\n💰 Saldo: *' + user.sangue + ' 🩸*' + conq);
    } else {
      user.sangue -= valor;
      user.vitoriasSeguidas = 0;
      user.derrotasSeguidas = (user.derrotasSeguidas || 0) + 1;
      if (user.sangue === 0) user.vezesZerado = (user.vezesZerado || 0) + 1;
      const conq = checarConquistas(user);
      salvarDb(db);
      return responder('🎲 O dado caiu no *' + caiu + '* (você apostou no *' + num + '*). Perdeu *-' + valor + ' 🩸*.\n💰 Saldo: *' + user.sangue + ' 🩸*' + conq);
    }
  }

  if (comando === 'slots' || comando === 'cacaniquel') {
    const valor = parseInt(args[0]);
    if (!valor || valor < 10) return responder('🎰 *CASSINO VAMPÍRICO*\nGire 3 rolos das trevas!\n• *Par igual:* ganha *1.5x*\n• *3 iguais:* ganha *4x*\n• *💎💎💎:* *JACKPOT 10x!*\n\n👉 Use: *' + p + 'cassino 100* (mínimo 10 🩸)');
    if (user.sangue < valor) return responder('🩸 Sangue insuficiente! Você tem *' + user.sangue + ' 🩸*.');

    await reagir('🎰');
    const simbolos = ['🦇', '🩸', '⚰️', '🧄', '💎'];
    const r1 = simbolos[crypto.randomInt(0, simbolos.length)];
    const r2 = simbolos[crypto.randomInt(0, simbolos.length)];
    const r3 = simbolos[crypto.randomInt(0, simbolos.length)];
    const visor = '🎰 *[ ' + r1 + ' | ' + r2 + ' | ' + r3 + ' ]*\n\n';

    if (r1 === '💎' && r2 === '💎' && r3 === '💎') {
      const lucro = valor * 9;
      user.sangue += lucro;
      user.jackpotsSeguidos = (user.jackpotsSeguidos || 0) + 1;
      user.vitoriasSeguidas = (user.vitoriasSeguidas || 0) + 1;
      user.derrotasSeguidas = 0;
      const conq = checarConquistas(user);
      salvarDb(db);
      return responder(visor + '💎 *MEGA JACKPOT 10x!* Você ganhou *+' + lucro + ' 🩸*!\n💰 Saldo: *' + user.sangue + ' 🩸*' + conq);
    }

    if (r1 === r2 && r2 === r3) {
      const lucro = valor * 3;
      user.sangue += lucro;
      user.vitoriasSeguidas = (user.vitoriasSeguidas || 0) + 1;
      user.derrotasSeguidas = 0;
      const conq = checarConquistas(user);
      salvarDb(db);
      return responder(visor + '🔥 *TRIPLO IGUAL (4x)!* Você ganhou *+' + lucro + ' 🩸*!\n💰 Saldo: *' + user.sangue + ' 🩸*' + conq);
    }

    if (r1 === r2 || r2 === r3 || r1 === r3) {
      const lucro = Math.floor(valor * 0.5);
      user.sangue += lucro;
      salvarDb(db);
      return responder(visor + '✨ *PAR IGUAL (1.5x)!* Você lucrou *+' + lucro + ' 🩸*!\n💰 Saldo: *' + user.sangue + ' 🩸*');
    }

    user.sangue -= valor;
    user.jackpotsSeguidos = 0;
    user.vitoriasSeguidas = 0;
    user.derrotasSeguidas = (user.derrotasSeguidas || 0) + 1;
    if (user.sangue === 0) user.vezesZerado = (user.vezesZerado || 0) + 1;
    const conq = checarConquistas(user);
    salvarDb(db);
    return responder(visor + '💀 *NADA COMBINOU!* Perdeu *-' + valor + ' 🩸*.\n💰 Saldo: *' + user.sangue + ' 🩸*' + conq);
  }

  return false;
}

module.exports = { comandosJogosSangue };
