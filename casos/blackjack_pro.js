const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

const JOGOS_21 = new Map();

function puxarCarta() {
  const cartas = [
    { n: 'A', v: 11 }, { n: '2', v: 2 }, { n: '3', v: 3 }, { n: '4', v: 4 },
    { n: '5', v: 5 }, { n: '6', v: 6 }, { n: '7', v: 7 }, { n: '8', v: 8 },
    { n: '9', v: 9 }, { n: '10', v: 10 }, { n: 'J', v: 10 }, { n: 'Q', v: 10 }, { n: 'K', v: 10 }
  ];
  return cartas[crypto.randomInt(0, cartas.length)];
}

function somarMao(mao) {
  let total = mao.reduce((s, c) => s + c.v, 0);
  let ases = mao.filter(c => c.n === 'A').length;
  while (total > 21 && ases > 0) { total -= 10; ases -= 1; }
  return total;
}

async function comandoBlackjackPro({ from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo;
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim().toLowerCase();
  const chave = from + '_' + remetente;

  if (JOGOS_21.has(chave)) {
    const acao = rawTxt.replace(/^[^a-z0-9]+/, '');
    if (['1', 'pedir', 'hit', '2', 'parar', 'stand'].includes(acao)) {
      const j = JOGOS_21.get(chave);
      const db = lerDb();
      const user = db[remetente];

      if (['1', 'pedir', 'hit'].includes(acao)) {
        j.player.push(puxarCarta());
        const ptsP = somarMao(j.player);
        const maoTxt = j.player.map(c => '[' + c.n + ']').join(' ');

        if (ptsP > 21) {
          JOGOS_21.delete(chave);
          user.derrotasSeguidas = (user.derrotasSeguidas || 0) + 1;
          user.vitoriasSeguidas = 0;
          salvarDb(db);
          return responder('🃏 *BLACKJACK 21*\n\n🧑 *Suas cartas:* ' + maoTxt + ' (*' + ptsP + '*)\n💥 *ESTOUROU 21!* Perdeu *-' + fmtNum(j.aposta) + ' 🩸*.');
        }

        return responder(
          '🃏 *BLACKJACK 21*\n\n' +
          '🧑 *Suas cartas:* ' + maoTxt + ' (*' + ptsP + ' pts*)\n' +
          '🎩 *Banca:* [' + j.dealer[0].n + '] [?]\n\n' +
          '👉 Responda *1* (*' + p + 'pedir*) ou *2* (*' + p + 'parar*)!'
        );
      }

      // Parar (2) — Banca joga até >= 17
      JOGOS_21.delete(chave);
      while (somarMao(j.dealer) < 17) j.dealer.push(puxarCarta());
      const ptsP = somarMao(j.player);
      const ptsD = somarMao(j.dealer);
      const txtP = j.player.map(c => '[' + c.n + ']').join(' ');
      const txtD = j.dealer.map(c => '[' + c.n + ']').join(' ');

      if (ptsD > 21 || ptsP > ptsD) {
        const premio = Math.floor(j.aposta * 2.2);
        user.sangue = (user.sangue || 0) + premio;
        user.vitoriasSeguidas = (user.vitoriasSeguidas || 0) + 1;
        user.derrotasSeguidas = 0;
        salvarDb(db);
        return responder('🃏 *BLACKJACK 21*\n\n🧑 *Você:* ' + txtP + ' (*' + ptsP + '*)\n🎩 *Banca:* ' + txtD + ' (*' + ptsD + '*)\n\n🏆 *VENCEU (2.2x)!* Ganhou *+' + fmtNum(premio) + ' 🩸*!');
      } else if (ptsP === ptsD) {
        user.sangue = (user.sangue || 0) + j.aposta;
        salvarDb(db);
        return responder('🃏 *BLACKJACK 21*\n\n🧑 *Você:* ' + txtP + ' (*' + ptsP + '*)\n🎩 *Banca:* ' + txtD + ' (*' + ptsD + '*)\n\n⚖️ *EMPATE!* Sua aposta de *' + fmtNum(j.aposta) + ' 🩸* foi devolvida.');
      } else {
        user.derrotasSeguidas = (user.derrotasSeguidas || 0) + 1;
        user.vitoriasSeguidas = 0;
        salvarDb(db);
        return responder('🃏 *BLACKJACK 21*\n\n🧑 *Você:* ' + txtP + ' (*' + ptsP + '*)\n🎩 *Banca:* ' + txtD + ' (*' + ptsD + '*)\n\n💀 *A BANCA VENCEU!* Perdeu *-' + fmtNum(j.aposta) + ' 🩸*.');
      }
    }
  }

  if (comando !== '21' && comando !== 'blackjack') return false;

  const db = lerDb();
  if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');
  const user = db[remetente];
  const aposta = parseValorAposta(args[0], user.sangue || 0);
  if (!aposta || aposta < 20 || aposta > (user.sangue || 0)) {
    return responder('🃏 Use: *' + p + '21 [valor, %, ½, ¾ ou tudo]*');
  }

  user.sangue -= aposta;
  salvarDb(db);

  const player = [puxarCarta(), puxarCarta()];
  const dealer = [puxarCarta(), puxarCarta()];
  JOGOS_21.set(chave, { aposta, player, dealer });

  return responder(
    '🃏 *BLACKJACK 21 INICIADO!*\n\n' +
    '🧑 *Suas cartas:* ' + player.map(c => '[' + c.n + ']').join(' ') + ' (*' + somarMao(player) + ' pts*)\n' +
    '🎩 *Banca:* [' + dealer[0].n + '] [?]\n\n' +
    '👉 Responda *1* (*' + p + 'pedir*) para puxar carta ou *2* (*' + p + 'parar*) para encerrar!'
  );
}

module.exports = { comandoBlackjackPro };
