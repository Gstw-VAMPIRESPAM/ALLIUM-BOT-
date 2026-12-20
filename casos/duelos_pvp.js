const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

const DUELOS_DADO = new Map();
const DUELOS_MOEDA = new Map();

async function comandoDuelosPvp({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo;
  const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg?.message?.extendedTextMessage?.contextInfo?.participant;

  // ==========================================================
  // 1. DUELO DE DADOS COM SUSPENSE (*dueloaposta -> *aceitarduelo -> *rolar)
  // ==========================================================
  if (['dueloaposta', 'casada', 'apostacasada'].includes(comando)) {
    const db = lerDb();
    const user = db[remetente];
    if (!user) return responder('❌ Crie seu perfil primeiro!');
    const valStr = args.find(a => !a.startsWith('@'));
    const valor = parseValorAposta(valStr, user.sangue || 0);
    if (!alvo || alvo === remetente || !db[alvo] || !valor || valor < 50 || valor > (user.sangue || 0)) {
      return responder('🎲 Use: *' + p + 'dueloaposta @usuario [valor, %, ½ ou tudo]*');
    }
    DUELOS_DADO.set(from, {
      p1: remetente, p2: alvo, valor,
      fase: 'aguardando', d1: null, d2: null, expira: Date.now() + 180000
    });
    return sock.sendMessage(from, {
      text: '🎲 *DUELO DE DADOS DESAFIADO!*\n\n🩸 *Aposta:* *' + fmtNum(valor) + ' 🩸* cada\n🔴 *Desafiante:* @' + remetente.split('@')[0] + '\n🔵 *Desafiado:* @' + alvo.split('@')[0] + '\n\n👉 @' + alvo.split('@')[0] + ', digite *' + p + 'aceitarduelo* para iniciar!',
      mentions: [remetente, alvo]
    }, { quoted: msg });
  }

  if (comando === 'aceitarduelo') {
    const d = DUELOS_DADO.get(from);
    if (!d || Date.now() > d.expira || d.fase !== 'aguardando') return responder('ℹ️ Nenhum duelo de dados aguardando.');
    if (d.p2 !== remetente) return responder('⚠️ Apenas o jogador desafiado pode aceitar!');
    const db = lerDb();
    if ((db[d.p1]?.sangue || 0) < d.valor || (db[d.p2]?.sangue || 0) < d.valor) {
      DUELOS_DADO.delete(from);
      return responder('❌ Um dos jogadores não tem saldo suficiente!');
    }
    db[d.p1].sangue -= d.valor;
    db[d.p2].sangue -= d.valor;
    salvarDb(db);
    d.fase = 'rolando';
    d.expira = Date.now() + 120000;

    return sock.sendMessage(from, {
      text: '🔥 *DUELO ACEITO! POTE: ' + fmtNum(d.valor * 2) + ' 🩸*\n\n🎯 Vez de @' + d.p1.split('@')[0] + '!\n👉 Digite *' + p + 'rolar* para jogar seu dado (d20)!',
      mentions: [d.p1]
    }, { quoted: msg });
  }

  if (comando === 'rolar') {
    const d = DUELOS_DADO.get(from);
    if (!d || d.fase !== 'rolando') return false;
    if (remetente !== d.p1 && remetente !== d.p2) return responder('⚠️ Você não está neste duelo!');

    if (remetente === d.p1 && d.d1 === null) {
      d.d1 = crypto.randomInt(1, 21);
      return sock.sendMessage(from, {
        text: '🎲 @' + d.p1.split('@')[0] + ' rolou o dado e tirou: *' + d.d1 + '* / 20!\n\n😱 *SUSPENSE!* Agora é a vez de @' + d.p2.split('@')[0] + '!\n👉 Digite *' + p + 'rolar* para tentar superar *' + d.d1 + '*!',
        mentions: [d.p1, d.p2]
      }, { quoted: msg });
    }

    if (remetente === d.p2 && d.d1 !== null && d.d2 === null) {
      d.d2 = crypto.randomInt(1, 21);
      if (d.d1 === d.d2) {
        const emp = d.d1;
        d.d1 = null; d.d2 = null;
        return sock.sendMessage(from, {
          text: '⚖️ *EMPATE NO DADO (' + emp + ' vs ' + emp + ')!*\n🔄 Desempate! @' + d.p1.split('@')[0] + ', digite *' + p + 'rolar* novamente!',
          mentions: [d.p1]
        }, { quoted: msg });
      }

      DUELOS_DADO.delete(from);
      const venceuP1 = d.d1 > d.d2;
      const winJid = venceuP1 ? d.p1 : d.p2;
      const db = lerDb();
      const pote = d.valor * 2;
      if (db[winJid]) db[winJid].sangue = (db[winJid].sangue || 0) + pote;
      salvarDb(db);

      return sock.sendMessage(from, {
        text: '🎲 *RESULTADO DO DUELO DE DADOS*\n\n' +
          '🔴 @' + d.p1.split('@')[0] + ': *' + d.d1 + '*\n' +
          '🔵 @' + d.p2.split('@')[0] + ': *' + d.d2 + '*\n\n' +
          '🏆 *VENCEDOR:* @' + winJid.split('@')[0] + '\n🩸 *Pote levado:* *+' + fmtNum(pote) + ' 🩸*!',
        mentions: [d.p1, d.p2]
      }, { quoted: msg });
    }
    return responder('⏳ Aguarde o outro jogador digitar *' + p + 'rolar*!');
  }

  // ==========================================================
  // 2. DUELO DE MOEDAS COM D10 (*duelomoedas -> *aceitarmoedas -> *d10)
  // ==========================================================
  if (comando === 'duelomoedas' || comando === 'moedasduelo') {
    const db = lerDb();
    const user = db[remetente];
    if (!user) return responder('❌ Crie seu perfil primeiro!');
    const valStr = args.find(a => !a.startsWith('@'));
    const valor = parseValorAposta(valStr, user.sangue || 0);
    if (!alvo || alvo === remetente || !db[alvo] || !valor || valor < 50 || valor > (user.sangue || 0)) {
      return responder('🪙 Use: *' + p + 'duelomoedas @usuario [valor, %, ½ ou tudo]*');
    }
    DUELOS_MOEDA.set(from, {
      p1: remetente, p2: alvo, valor,
      m1: 3, m2: 3, r1: null, r2: null,
      fase: 'aguardando', expira: Date.now() + 180000
    });
    return sock.sendMessage(from, {
      text: '🪙 *DUELO DE MOEDAS (3 MOEDAS + d10)!*\n\n🩸 *Aposta:* *' + fmtNum(valor) + ' 🩸* cada\n🔴 @' + remetente.split('@')[0] + ' (🪙🪙🪙)\n🔵 @' + alvo.split('@')[0] + ' (🪙🪙🪙)\n\n👉 @' + alvo.split('@')[0] + ', digite *' + p + 'aceitarmoedas* para começar!',
      mentions: [remetente, alvo]
    }, { quoted: msg });
  }

  if (comando === 'aceitarmoedas') {
    const m = DUELOS_MOEDA.get(from);
    if (!m || Date.now() > m.expira || m.fase !== 'aguardando') return responder('ℹ️ Nenhum duelo de moedas aguardando.');
    if (m.p2 !== remetente) return responder('⚠️ Apenas o jogador desafiado pode aceitar!');
    const db = lerDb();
    if ((db[m.p1]?.sangue || 0) < m.valor || (db[m.p2]?.sangue || 0) < m.valor) {
      DUELOS_MOEDA.delete(from);
      return responder('❌ Saldo insuficiente!');
    }
    db[m.p1].sangue -= m.valor;
    db[m.p2].sangue -= m.valor;
    salvarDb(db);
    m.fase = 'jogando';
    return sock.sendMessage(from, {
      text: '⚔️ *DUELO DE MOEDAS INICIADO!* (Pote: *' + fmtNum(m.valor * 2) + ' 🩸*)\n\n🎯 Ambos jogam *' + p + 'd10*! Quem tirar o maior número quebra 1 moeda do outro!\n👉 Comece @' + m.p1.split('@')[0] + ' com *' + p + 'd10*!',
      mentions: [m.p1, m.p2]
    }, { quoted: msg });
  }

  if (comando === 'd10') {
    const m = DUELOS_MOEDA.get(from);
    if (!m || m.fase !== 'jogando') return false;
    if (remetente !== m.p1 && remetente !== m.p2) return responder('⚠️ Você não está neste duelo de moedas!');

    if (remetente === m.p1 && m.r1 === null) {
      m.r1 = crypto.randomInt(1, 11);
      return sock.sendMessage(from, {
        text: '🎲 @' + m.p1.split('@')[0] + ' rolou o d10 e tirou: *' + m.r1 + '* / 10!\n👉 Vez de @' + m.p2.split('@')[0] + ' digitar *' + p + 'd10*!',
        mentions: [m.p1, m.p2]
      }, { quoted: msg });
    }

    if (remetente === m.p2 && m.r1 !== null && m.r2 === null) {
      m.r2 = crypto.randomInt(1, 11);
      const dado1 = m.r1, dado2 = m.r2;
      m.r1 = null; m.r2 = null;

      let resumo = '🎲 *RODADA DO d10:*\n🔴 @' + m.p1.split('@')[0] + ': *' + dado1 + '* | 🔵 @' + m.p2.split('@')[0] + ': *' + dado2 + '*\n\n';
      if (dado1 > dado2) {
        m.m2 -= 1;
        resumo += '💥 @' + m.p1.split('@')[0] + ' *QUEBROU 1 MOEDA* de @' + m.p2.split('@')[0] + '!\n';
      } else if (dado2 > dado1) {
        m.m1 -= 1;
        resumo += '💥 @' + m.p2.split('@')[0] + ' *QUEBROU 1 MOEDA* de @' + m.p1.split('@')[0] + '!\n';
      } else {
        resumo += '⚖️ *EMPATE!* Nenhuma moeda quebrou!\n';
      }

      const v1 = '🪙'.repeat(m.m1) || '💀 (0)';
      const v2 = '🪙'.repeat(m.m2) || '💀 (0)';
      resumo += '\n🔴 @' + m.p1.split('@')[0] + ': ' + v1 + '\n🔵 @' + m.p2.split('@')[0] + ': ' + v2;

      if (m.m1 <= 0 || m.m2 <= 0) {
        DUELOS_MOEDA.delete(from);
        const winJid = m.m1 > 0 ? m.p1 : m.p2;
        const db = lerDb();
        const pote = m.valor * 2;
        if (db[winJid]) db[winJid].sangue = (db[winJid].sangue || 0) + pote;
        salvarDb(db);
        resumo += '\n\n🏆 *VENCEDOR DO DUELO:* @' + winJid.split('@')[0] + '\n🩸 *Levou o pote:* *+' + fmtNum(pote) + ' 🩸*!';
      } else {
        resumo += '\n\n👉 Próxima rodada: @' + m.p1.split('@')[0] + ' digite *' + p + 'd10*!';
      }

      return sock.sendMessage(from, { text: resumo, mentions: [m.p1, m.p2] }, { quoted: msg });
    }
    return responder('⏳ Aguarde a vez do outro jogador!');
  }

  return false;
}

module.exports = { comandoDuelosPvp };
