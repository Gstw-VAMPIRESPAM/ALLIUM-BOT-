const { checarConquistas } = require('./economia');
const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const caminhoDb = './dados/usuarios.json';

const duelosAtivos = {};

function lerDb() {
  if (!fs.existsSync(caminhoDb)) fs.writeFileSync(caminhoDb, JSON.stringify({}));
  return JSON.parse(fs.readFileSync(caminhoDb));
}

function salvarDb(db) {
  fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2));
}

async function comandosDuelo(sock, msg, comando, args, from, remetente, responder, reagir) {
  const p = config.prefixo;

  if (comando === 'apostacasada' || comando === 'duelo') {
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;
    const valorArg = args.find(a => !a.startsWith('@') && !isNaN(parseInt(a)));
    const valor = parseInt(valorArg) || 100;

    if (!alvo || alvo === remetente || valor <= 0) {
      await reagir('❌');
      return responder('⚔️ Use: *' + p + 'apostacasada @usuario 200* (ou responda a mensagem da pessoa com *' + p + 'apostacasada 200*).');
    }

    const db = lerDb();
    if (!db[remetente] || db[remetente].sangue < valor) return responder('🩸 Você não tem *' + valor + ' 🩸* disponíveis!');
    if (!db[alvo] || db[alvo].sangue < valor) return responder('🩸 O oponente não tem perfil ou não possui *' + valor + ' 🩸* para cobrir a aposta!');

    duelosAtivos[from] = {
      p1: remetente,
      p2: alvo,
      valor: valor,
      aceito: false,
      expira: Date.now() + 180000
    };

    await reagir('⚔️');
    await sock.sendMessage(from, {
      text: '⚔️ *DESAFIO DE APOSTA CASADA!*\n\n' +
        '🧛 *Desafiante:* @' + remetente.split('@')[0] + '\n' +
        '🦇 *Desafiado:* @' + alvo.split('@')[0] + '\n' +
        '💰 *Valor da Aposta:* ' + valor + ' 🩸 cada (Pote: *' + (valor * 2) + ' 🩸*)\n\n' +
        '👉 @' + alvo.split('@')[0] + ', digite *' + p + 'aceitar* ou *' + p + 'recusar*!',
      mentions: [remetente, alvo]
    }, { quoted: msg });
    return true;
  }

  if (comando === 'recusar') {
    const duelo = duelosAtivos[from];
    if (!duelo || (remetente !== duelo.p2 && remetente !== duelo.p1)) return false;
    delete duelosAtivos[from];
    await reagir('🏳️');
    return responder('🏳️ Desafio de aposta casada cancelado.');
  }

  if (comando === 'aceitar') {
    const duelo = duelosAtivos[from];
    if (!duelo || Date.now() > duelo.expira) return responder('❌ Não há nenhum desafio pendente aqui.');
    if (remetente !== duelo.p2) return responder('❌ Apenas o jogador desafiado pode aceitar!');

    const db = lerDb();
    if (db[duelo.p1].sangue < duelo.valor || db[duelo.p2].sangue < duelo.valor) {
      delete duelosAtivos[from];
      return responder('❌ Um dos jogadores não tem mais saldo suficiente!');
    }

    duelo.aceito = true;
    await reagir('🧄');
    await sock.sendMessage(from, {
      text: '🔥 *APOSTA CASADA ACEITA!* (Pote: *' + (duelo.valor * 2) + ' 🩸*)\n\n' +
        'Escolham um jogo digitando *' + p + 'jogo [número]*:\n\n' +
        '1️⃣ *Dado da Morte* (Maior número de 1 a 100 vence)\n' +
        '2️⃣ *Roleta de Prata* (6 câmaras, 1 bala — quem sobreviver leva)\n' +
        '3️⃣ *Cara ou Coroa Mortal* (Sorteio direto 50/50)',
      mentions: [duelo.p1, duelo.p2]
    }, { quoted: msg });
    return true;
  }

  if (comando === 'jogo') {
    const duelo = duelosAtivos[from];
    if (!duelo || !duelo.aceito) return responder('❌ Nenhum duelo aceito aguardando escolha de jogo.');
    if (remetente !== duelo.p1 && remetente !== duelo.p2) return responder('❌ Apenas os dois duelistas podem escolher o jogo!');

    const esc = args[0];
    if (!['1', '2', '3'].includes(esc)) return responder('Escolha *' + p + 'jogo 1*, *' + p + 'jogo 2* ou *' + p + 'jogo 3*!');

    const db = lerDb();
    if (db[duelo.p1].sangue < duelo.valor || db[duelo.p2].sangue < duelo.valor) {
      delete duelosAtivos[from];
      return responder('❌ Saldo insuficiente para concluir o duelo.');
    }

    delete duelosAtivos[from];
    await reagir('🧄');

    let vencedor, perdedor, resumo = '';

    if (esc === '1') {
      const d1 = crypto.randomInt(1, 101);
      const d2 = crypto.randomInt(1, 101);
      vencedor = d1 >= d2 ? duelo.p1 : duelo.p2;
      perdedor = vencedor === duelo.p1 ? duelo.p2 : duelo.p1;
      resumo = '🎲 *DADO DA MORTE*\n• @' + duelo.p1.split('@')[0] + ': *' + d1 + '*\n• @' + duelo.p2.split('@')[0] + ': *' + d2 + '*';
    } else if (esc === '2') {
      const bala = crypto.randomInt(1, 7);
      const caiuP1 = bala % 2 === 1;
      perdedor = caiuP1 ? duelo.p1 : duelo.p2;
      vencedor = perdedor === duelo.p1 ? duelo.p2 : duelo.p1;
      resumo = '🔫 *ROLETA DE PRATA*\n💥 A bala estava na câmara *' + bala + '* e atingiu @' + perdedor.split('@')[0] + '!';
    } else {
      const deuP1 = crypto.randomInt(0, 2) === 0;
      vencedor = deuP1 ? duelo.p1 : duelo.p2;
      perdedor = vencedor === duelo.p1 ? duelo.p2 : duelo.p1;
      resumo = '🪙 *CARA OU COROA MORTAL*\nA moeda brilhou a favor de @' + vencedor.split('@')[0] + '!';
    }

    db[perdedor].sangue -= duelo.valor;
    db[vencedor].sangue += duelo.valor;
    db[vencedor].duelosVencidos = (db[vencedor].duelosVencidos || 0) + 1;
    const msgConq = checarConquistas(db[vencedor]);
    salvarDb(db);
    if (msgConq) await responder(msgConq.trim());

    await sock.sendMessage(from, {
      text: resumo + '\n\n🏆 *VENCEDOR:* @' + vencedor.split('@')[0] + ' levou *+' + duelo.valor + ' 🩸* (Pote total: *' + (duelo.valor * 2) + ' 🩸*)!',
      mentions: [duelo.p1, duelo.p2]
    }, { quoted: msg });
    return true;
  }

  return false;
}

module.exports = { comandosDuelo };
