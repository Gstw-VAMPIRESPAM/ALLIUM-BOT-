const { fmtNum, parseValorAposta } = require('./parser_apostas');
const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

async function comandoMecanicasExtras({ sock, from, remetente, msg, comando, args, responder, reagir }) {
  const cmds = ['espelho', 'ampulheta', 'luacheia', 'pentagrama', 'bomba', 'corrida'];
  if (!cmds.includes(comando)) return false;

  const db = lerDb();
  const p = config.prefixo;
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const user = db[remetente];
  const alvo = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];

  // Bloqueio se estiver selado
  if (user.seladoAte && Date.now() < user.seladoAte) {
    const s = Math.ceil((user.seladoAte - Date.now()) / 1000);
    return responder('✝️ *VOCÊ ESTÁ SELADO!* Aguarde *' + s + 's* ou peça *' + p + 'libertar @você*!');
  }

  // 1. *espelho @user — Copia o título equipado do alvo
  if (comando === 'espelho') {
    if ((user.espelhos || 0) < 1) return responder('🪞 Você não tem *Espelho Sombrio*! Compre na *' + p + 'loja*.');
    if (!alvo || !db[alvo]) return responder('🪞 Marque alguém! Ex: *' + p + 'espelho @usuario*');
    user.espelhos -= 1;
    user.titulo = db[alvo].titulo || 'Recém-Transformado';
    if (!user.titulosObtidos.includes('Mestre das Sombras 🪞')) user.titulosObtidos.push('Mestre das Sombras 🪞');
    salvarDb(db);
    return responder('🪞 *ESPELHO SOMBRIO ATIVADO!* Você copiou o título *' + user.titulo + '*!');
  }

  // 2. *ampulheta — Avança sua rotação pessoal da loja
  if (comando === 'ampulheta') {
    if ((user.ampulhetas || 0) < 1) return responder('⌛ Você não tem *Ampulheta Carmesim*!');
    user.ampulhetas -= 1;
    user.offsetLoja = (user.offsetLoja || 0) + 1;
    salvarDb(db);
    return responder('⌛ *AMPULHETA QUEBRADA!* Sua vitrine rotativa em *' + p + 'loja* acaba de mudar!');
  }

  // 3. *luacheia — Ativa bônus 2x na próxima caça
  if (comando === 'luacheia') {
    if ((user.orbes || 0) < 1) return responder('🌕 Você não tem *Orbe da Lua Cheia*!');
    user.orbes -= 1;
    user.chicotes = (user.chicotes || 0) + 2;
    salvarDb(db);
    return responder('🌕 *LUA CHEIA INVOCADA!* Suas próximas *2 caçadas* renderão muito mais sangue!');
  }

  // 4. *pentagrama @user — Drena 10% do sangue do alvo
  if (comando === 'pentagrama') {
    if ((user.pentagramas || 0) < 1) return responder('🔯 Você não tem *Pentagrama Obscuro*!');
    if (!alvo || alvo === remetente || !db[alvo]) return responder('🔯 Marque um alvo válido! Ex: *' + p + 'pentagrama @usuario*');
    const vitima = db[alvo];
    const drenado = Math.max(50, Math.floor((vitima.sangue || 0) * 0.1));
    if ((vitima.sangue || 0) < drenado) return responder('❌ O alvo está sem sangue suficiente para o ritual.');
    user.pentagramas -= 1;
    vitima.sangue -= drenado;
    user.sangue = (user.sangue || 0) + drenado;
    if (!user.titulosObtidos.includes('Bruxo do Pentagrama 🔯')) user.titulosObtidos.push('Bruxo do Pentagrama 🔯');
    salvarDb(db);
    return sock.sendMessage(from, {
      text: '🔯 *RITUAL DO PENTAGRAMA!* Você drenou *' + drenado.toLocaleString('pt-BR') + ' 🩸* de @' + alvo.split('@')[0] + '!',
      mentions: [alvo]
    }, { quoted: msg });
  }

  // *masmorra [valor/%/½/¾/tudo]
  if (comando === 'masmorra' || comando === 'dungeon') {
    const aposta = parseValorAposta(args[0], user.sangue || 0);
    if (!aposta || aposta < 20 || aposta > (user.sangue || 0)) {
      return responder('🏰 Use: *' + p + 'masmorra [valor, %, ½, ¾ ou tudo]*');
    }
    user.sangue -= aposta;
    const roll = Math.random();
    if (roll < 0.36) {
      const mult = roll < 0.08 ? 3.5 : 2.1;
      const premio = Math.floor(aposta * mult);
      user.sangue += premio;
      user.vitoriasSeguidas = (user.vitoriasSeguidas || 0) + 1;
      user.derrotasSeguidas = 0;
      salvarDb(db);
      return responder(
        '🏰 *MASMORRA CONQUISTADA (' + mult + 'x)!*\n' +
        '⚔️ Você derrotou o guardião e saqueou o tesouro!\n' +
        '🩸 *Retorno:* *+' + fmtNum(premio) + ' 🩸*\n' +
        '🔥 *Vitórias:* ' + user.vitoriasSeguidas + 'x | 💀 *Derrotas:* 0x\n' +
        '🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*'
      );
    }
    user.derrotasSeguidas = (user.derrotasSeguidas || 0) + 1;
    user.vitoriasSeguidas = 0;
    user.jackpotsSeguidos = 0;
    salvarDb(db);
    return responder(
      '🏰 *DERROTADO NA MASMORRA!*\n' +
      '💀 Uma armadilha abissal consumiu *-' + fmtNum(aposta) + ' 🩸*!\n' +
      '🔥 *Vitórias:* 0x | 💀 *Derrotas:* ' + user.derrotasSeguidas + 'x\n' +
      '🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*'
    );
  }

  // 5. *bomba [1|2|3] [valor/%/½/¾/tudo] — 1 fio seguro de 3 (2.4x)
  if (comando === 'bomba') {
    const fio = parseInt(args[0], 10);
    const aposta = parseValorAposta(args[1], user.sangue || 0);
    if (![1, 2, 3].includes(fio) || !aposta || aposta < 20 || aposta > (user.sangue || 0)) {
      return responder('💣 Use: *' + p + 'bomba [fio 1, 2 ou 3] [valor, %, ½ ou tudo]*');
    }
    user.sangue -= aposta;
    const fioSeguro = crypto.randomInt(1, 4);
    if (fio === fioSeguro) {
      const premio = Math.floor(aposta * 2.4);
      user.sangue += premio;
      salvarDb(db);
      return responder('✂️ *DESARMADA!* O único fio seguro era o *' + fioSeguro + '*!\n🎉 Ganhou *+' + fmtNum(premio) + ' 🩸*! (Saldo: *' + fmtNum(user.sangue) + ' 🩸*)');
    }
    salvarDb(db);
    return responder('💥 *CABUM!* Apenas o fio *' + fioSeguro + '* era seguro! Perdeu *-' + fmtNum(aposta) + ' 🩸*.');
  }

  // 6. *corrida [1-5] [valor/%/½/¾/tudo] — 5 Morcegos (3.8x)
  if (comando === 'corrida') {
    const esc = parseInt(args[0], 10);
    const aposta = parseValorAposta(args[1], user.sangue || 0);
    if (![1, 2, 3, 4, 5].includes(esc) || !aposta || aposta < 20 || aposta > (user.sangue || 0)) {
      return responder('🦇 Use: *' + p + 'corrida [morcego 1 a 5] [valor, %, ½ ou tudo]*');
    }
    user.sangue -= aposta;
    const vencedor = crypto.randomInt(1, 6);
    const nomesM = ['', '🦇 Drácula', '🦇 Nosferatu', '🦇 Alucard', '🦇 Morbius', '🦇 Carmilla'];
    if (esc === vencedor) {
      const premio = Math.floor(aposta * 3.8);
      user.sangue += premio;
      salvarDb(db);
      return responder('🏁 *CORRIDA DE MORCEGOS*\n🏆 Vencedor: *#' + vencedor + ' ' + nomesM[vencedor] + '*!\n🎉 Ganhou *+' + fmtNum(premio) + ' 🩸*!');
    }
    salvarDb(db);
    return responder('🏁 *CORRIDA DE MORCEGOS*\n🏆 Vencedor: *#' + vencedor + ' ' + nomesM[vencedor] + '*!\n💀 Seu morcego perdeu (-*' + fmtNum(aposta) + ' 🩸*).');
  }

  return false;
}

module.exports = { comandoMecanicasExtras };
