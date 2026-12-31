const crypto = require('crypto');
const { fmtNum } = require('./parser_apostas');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

const JOGOS_NUM = new Map();

async function processarPalpiteNumero(sock, msg, from, remetente, body) {
  const j = JOGOS_NUM.get(from);
  if (!j || !body || !from.endsWith('@g.us')) return false;
  const txt = body.trim();
  if (!/^(50|[1-4]?[0-9])$/.test(txt)) return false;
  const n = parseInt(txt, 10);
  if (n < 1 || n > 50) return false;

  j.tentativas += 1;
  if (n === j.alvo) {
    JOGOS_NUM.delete(from);
    clearTimeout(j.timer);
    const db = lerDbRapido();
    const nv = Math.min(200, db[remetente]?.nivel || 1);
    const premio = 1000 + (nv * 250);
    if (db[remetente]) {
      db[remetente].sangue = (db[remetente].sangue || 0) + premio;
      db[remetente].vitoriasJogos = (db[remetente].vitoriasJogos || 0) + 1;
      salvarDbRapido(db);
    }
    await sock.sendMessage(from, {
      text: '🎯🎉 *NA MOSCA!* @' + remetente.split('@')[0] + ' acertou o número *' + j.alvo + '* na *' + j.tentativas + 'ª tentativa* e ganhou *+' + fmtNum(premio) + ' 🩸*!',
      mentions: [remetente]
    }, { quoted: msg });
    return true;
  }

  if (j.tentativas >= 7) {
    JOGOS_NUM.delete(from);
    clearTimeout(j.timer);
    await sock.sendMessage(from, { text: '💀 *FIM DE JOGO!* Esgotaram as 7 tentativas! O número secreto era *' + j.alvo + '*.' }, { quoted: msg });
    return true;
  }

  const dica = n < j.alvo ? '⬆️ *MAIS ALTO* que ' + n : '⬇️ *MAIS BAIXO* que ' + n;
  await sock.sendMessage(from, { text: dica + ' _(' + (7 - j.tentativas) + ' tentativas restantes)_' }, { quoted: msg });
  return true;
}

async function comandoAdivinharNum({ sock, from, comando, responder }) {
  if (!['adivinhar', 'numero', 'numsecreto'].includes(comando)) return false;
  if (!from.endsWith('@g.us')) return responder('🎯 Use em grupos!');
  if (JOGOS_NUM.has(from)) return responder('🎯 Já existe um número secreto ativo! Digite um número de *1 a 50* no chat.');
  const alvo = crypto.randomInt(1, 51);
  const timer = setTimeout(() => {
    if (JOGOS_NUM.get(from)?.alvo === alvo) {
      JOGOS_NUM.delete(from);
      sock.sendMessage(from, { text: '⌛ *TEMPO ESGOTADO!* O número secreto era *' + alvo + '*.' }).catch(() => {});
    }
  }, 45000);
  JOGOS_NUM.set(from, { alvo, tentativas: 0, timer });
  return responder('🎯🔢 *ADIVINHE O NÚMERO (1 a 50)!*\nVocês têm *7 tentativas* e *45 segundos*.\n👉 Digite apenas o número direto no chat!');
}
module.exports = { comandoAdivinharNum, processarPalpiteNumero };
