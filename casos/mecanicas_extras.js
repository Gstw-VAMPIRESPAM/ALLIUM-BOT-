const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

const MASMORRAS_ATIVAS = new Map();
const MULTS_SALA = [1.3, 1.8, 2.5];

async function comandoMecanicasExtras({ sock, from, remetente, msg, comando, args, responder }) {
  const cmds = ['espelho', 'ampulheta', 'luacheia', 'pentagrama', 'masmorra', 'dungeon', 'porta', 'sairmasmorra', 'escolherbau', 'baus', 'bomba', 'corrida'];
  if (!cmds.includes(comando)) return false;

  const db = lerDbRapido();
  const p = config.prefixo;
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const user = db[remetente];
  const alvo = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
  const chaveMasm = from + '_' + remetente;

  if (comando === 'espelho' && (user.espelhos || 0) >= 1 && alvo && db[alvo]) {
    user.espelhos -= 1; user.titulo = db[alvo].titulo || 'Recém-Transformado';
    if (!Array.isArray(user.titulosObtidos)) user.titulosObtidos = [];
    if (!user.titulosObtidos.includes(user.titulo)) user.titulosObtidos.push(user.titulo);
    salvarDbRapido(db);
    return responder('🪞 *ESPELHO SOMBRIO!* Copiou o título *' + user.titulo + '*!');
  }
  if (comando === 'ampulheta' && (user.ampulhetas || 0) >= 1) {
    user.ampulhetas -= 1; user.offsetLoja = (user.offsetLoja || 0) + 1; salvarDbRapido(db);
    return responder('⌛ *AMPULHETA QUEBRADA!* Vitrine atualizada!');
  }
  if (comando === 'luacheia' && (user.orbes || 0) >= 1) {
    user.orbes -= 1; user.chicotes = (user.chicotes || 0) + 2; salvarDbRapido(db);
    return responder('🌕 *LUA CHEIA!* Próximas *2 caçadas* +50% cada!');
  }
  if (comando === 'pentagrama' && (user.pentagramas || 0) >= 1 && alvo && alvo !== remetente && db[alvo]) {
    const drenado = Math.max(50, Math.floor((db[alvo].sangue || 0) * 0.1));
    if ((db[alvo].sangue || 0) < drenado) return responder('❌ Alvo sem sangue suficiente.');
    user.pentagramas -= 1; db[alvo].sangue -= drenado; user.sangue = (user.sangue || 0) + drenado; salvarDbRapido(db);
    return sock.sendMessage(from, { text: '🔯 *PENTAGRAMA!* Drenou *' + fmtNum(drenado) + ' 🩸* de @' + alvo.split('@')[0] + '!', mentions: [alvo] }, { quoted: msg });
  }
  if (comando === 'masmorra' || comando === 'dungeon') {
    if (MASMORRAS_ATIVAS.has(chaveMasm)) return responder('🏰 Você já está na Masmorra! Use *' + p + 'porta [1-3]* ou *' + p + 'sairmasmorra*!');
    const aposta = parseValorAposta(args[0], user.sangue || 0);
    if (!aposta || aposta < 20 || aposta > (user.sangue || 0)) return responder('🏰 Use: *' + p + 'masmorra [valor, %, ½, ¾ ou tudo]*');
    user.sangue -= aposta; salvarDbRapido(db);
    MASMORRAS_ATIVAS.set(chaveMasm, { aposta, sala: 1, mult: 1.0, armadilha: crypto.randomInt(1, 4), laminaUsada: false });
    return responder('🏰 *MASMORRA — SALA 1/3* (Prêmio: *1.3x*)\n🚪 [ 1 ] [ 2 ] [ 3 ]\n👉 Escolha: *' + p + 'porta 1*, *2* ou *3*!');
  }
  if (comando === 'porta') {
    const m = MASMORRAS_ATIVAS.get(chaveMasm);
    if (!m) return responder('ℹ️ Inicie com *' + p + 'masmorra [valor]*.');
    const esc = parseInt(args[0], 10);
    if (![1, 2, 3].includes(esc)) return responder('🚪 Escolha *1*, *2* ou *3*!');
    const morcego = (user.petsEquipados || []).find(x => x.id === 'morcego_esc');
    const chanceEscapar = morcego ? Math.min(0.40, 0.15 + (morcego.nivel || 1) * 0.02 + (morcego.ascensao || 0) * 0.03) : 0;
    const caiuArmadilha = (esc === m.armadilha) || (m.sala >= 2 && Math.random() < (m.sala === 2 ? 0.15 : 0.25));
    if (caiuArmadilha) {
      let salvou = false;
      if (!m.laminaUsada && (user.laminas || 0) > 0) {
        m.laminaUsada = true;
        user.laminas -= 1;
        salvou = Math.random() < 0.60;
      } else if (Math.random() < chanceEscapar) {
        salvou = true;
      }
      if (salvou) {
        salvarDbRapido(db); m.armadilha = crypto.randomInt(1, 4);
        return responder('🪃🦇 *ESCAPOU POR UM TRIZ DA ARMADILHA NA PORTA ' + esc + '!* _(Limite de 1 Lâmina Cruzada/masmorra)_\nEscolha outra porta (*' + p + 'porta 1-3*)!');
      }
      MASMORRAS_ATIVAS.delete(chaveMasm); user.derrotasSeguidas = (user.derrotasSeguidas || 0) + 1; user.vitoriasSeguidas = 0; salvarDbRapido(db);
      return responder('💀 *ARMADILHA NA PORTA ' + esc + '!* Caiu na Sala ' + m.sala + ' e perdeu *-' + fmtNum(m.aposta) + ' 🩸*!');
    }
    m.mult = MULTS_SALA[m.sala - 1];
    const acum = Math.floor(m.aposta * m.mult);
    if (m.sala >= 3) {
      MASMORRAS_ATIVAS.delete(chaveMasm); user.sangue += acum; user.vitoriasSeguidas = (user.vitoriasSeguidas || 0) + 1; salvarDbRapido(db);
      return responder('👑 *MASMORRA ZERADA (2.5x)!* Ganhou *+' + fmtNum(acum) + ' 🩸*!');
    }
    m.sala += 1; m.armadilha = crypto.randomInt(1, 4);
    return responder('💎 *SALA ' + (m.sala - 1) + ' LIMPA!* Acumulado (*' + m.mult + 'x*): *' + fmtNum(acum) + ' 🩸*\n🚪 *SALA ' + m.sala + '/3 (' + MULTS_SALA[m.sala - 1] + 'x)* — *' + p + 'porta [1-3]* ou *' + p + 'sairmasmorra*');
  }
  if (comando === 'sairmasmorra') {
    const m = MASMORRAS_ATIVAS.get(chaveMasm);
    if (!m || m.sala === 1) return responder('⚠️ Passe pelo menos da Sala 1 antes de sair!');
    MASMORRAS_ATIVAS.delete(chaveMasm);
    const total = Math.floor(m.aposta * m.mult);
    user.sangue += total; salvarDbRapido(db);
    return responder('🏃‍♂️💰 *SAIU DA MASMORRA (' + m.mult + 'x):* *+' + fmtNum(total) + ' 🩸*!');
  }
  if (comando === 'escolherbau' || comando === 'baus') {
    const esc = parseInt(args[0], 10);
    const aposta = parseValorAposta(args[1], user.sangue || 0);
    if (![1, 2, 3].includes(esc) || !aposta || aposta < 20 || aposta > (user.sangue || 0)) return responder('🧰 Use: *' + p + 'escolherbau [1-3] [valor/%]*');
    user.sangue -= aposta;
    const win = crypto.randomInt(1, 4);
    if (esc === win) { const pr = Math.floor(aposta * 2.0); user.sangue += pr; salvarDbRapido(db); return responder('🧰✨ *BAÚ #' + esc + ' PREMIADO (2.0x)!* *+' + fmtNum(pr) + ' 🩸*'); }
    salvarDbRapido(db);
    return responder('💀 *BAÚ #' + esc + ' VAZIO!* Era o *#' + win + '* (-*' + fmtNum(aposta) + ' 🩸*).');
  }
  return false;
}
module.exports = { comandoMecanicasExtras };
