const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

const SESSOES_RR = new Map();
const TABELA_RR = {
  1: [0.45, 1.05, 1.85, 3.00, 5.20],
  2: [0.75, 1.75, 3.40, 6.50],
  3: [1.25, 3.00, 6.20],
  4: [2.30, 6.50],
  5: [5.50]
};

async function comandoRoletaPro({ from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo;
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim().toLowerCase();
  const chaveRR = from + '_' + remetente;

  if (SESSOES_RR.has(chaveRR)) {
    const limpo = rawTxt.replace(/^[^a-z0-9]+/, '');
    if (['puxar', 'continuar', 'atirar', '1', 'sacar', 'parar', '2'].includes(limpo)) {
      const ses = SESSOES_RR.get(chaveRR);
      const db = lerDb();
      const user = db[remetente];

      if (['sacar', 'parar', '2'].includes(limpo)) {
        SESSOES_RR.delete(chaveRR);
        const lucro = Math.floor(ses.aposta * ses.lucroAtual);
        user.sangue = (user.sangue || 0) + ses.aposta + lucro;
        user.vitoriasSeguidas = (user.vitoriasSeguidas || 0) + 1;
        user.derrotasSeguidas = 0;
        salvarDb(db);
        return responder('💰 *SAQUE REALIZADO!*\n📈 *Lucro (+' + Math.round(ses.lucroAtual * 100) + '%):* *+' + fmtNum(lucro) + ' 🩸*\n🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*');
      }

      const camarasRest = 6 - ses.rodada;
      if (crypto.randomInt(1, camarasRest + 1) <= ses.balas) {
        SESSOES_RR.delete(chaveRR);
        let extra = '';
        if ((user.pactos || 0) > 0) {
          user.pactos -= 1;
          const dev = Math.floor(ses.aposta * 0.5);
          user.sangue = (user.sangue || 0) + dev;
          extra = '\n📜 *Pacto de Sangue* devolveu *+' + fmtNum(dev) + ' 🩸*!';
        }
        salvarDb(db);
        user.derrotasSeguidas = (user.derrotasSeguidas || 0) + 1;
        user.vitoriasSeguidas = 0;
        user.jackpotsSeguidos = 0;
        salvarDb(db);
        return responder('💥 *BANG!! A BALA DISPAROU!* Perdeu *-' + fmtNum(ses.aposta) + ' 🩸*.' + extra);
      }

      ses.rodada += 1;
      const listaM = TABELA_RR[ses.balas];
      ses.lucroAtual = listaM[ses.rodada - 1];
      const maxRod = 6 - ses.balas;

      if (ses.rodada >= maxRod) {
        SESSOES_RR.delete(chaveRR);
        const lucro = Math.floor(ses.aposta * ses.lucroAtual);
        user.sangue = (user.sangue || 0) + ses.aposta + lucro;
        salvarDb(db);
        return responder('🔥 *SOBREVIVEU A TODAS AS RODADAS!*\n🏆 *Lucro Máximo (+' + Math.round(ses.lucroAtual * 100) + '%):* *+' + fmtNum(lucro) + ' 🩸*\n🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*');
      }

      return responder(
        '🔫 *CLICK!* Câmara ' + ses.rodada + ' vazia! (' + ses.balas + '/6 balas)\n' +
        '📈 *Lucro atual (+' + Math.round(ses.lucroAtual * 100) + '%):* *+' + fmtNum(Math.floor(ses.aposta * ses.lucroAtual)) + ' 🩸*\n' +
        '🔥 *Próxima rodada (' + (ses.rodada + 1) + '/' + maxRod + '):* *+' + Math.round(listaM[ses.rodada] * 100) + '%*\n' +
        '👉 Responda *1* (*' + p + 'puxar*) para continuar ou *2* (*' + p + 'sacar*) para parar!'
      );
    }
  }

  if (!['rr', 'roletarussa', 'rrtudo'].includes(comando)) return false;

  const db = lerDb();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const user = db[remetente];
  const saldo = user.sangue || 0;
  const aposta = comando === 'rrtudo' ? saldo : parseValorAposta(args[0], saldo);

  if (!aposta || aposta < 10 || aposta > saldo) {
    return responder('🔫 Use: *' + p + 'rr [valor/%/fração] [balas 1-5 ou aleatorio]*\nEx: *' + p + 'rr 70% 1* ou *' + p + 'rr 1/3 aleatorio*');
  }

  const argB = (comando === 'rrtudo' ? args[0] : args[1]) || '1';
  const balas = /aleat|rand/i.test(argB) ? crypto.randomInt(1, 6) : Math.min(5, Math.max(1, parseInt(argB, 10) || 1));

  user.sangue -= aposta;
  if (crypto.randomInt(1, 7) <= balas) {
    salvarDb(db);
    return responder('💥 *BANG!!* A bala estava na 1ª câmara (' + balas + '/6 balas)!\n💀 Perdeu *-' + fmtNum(aposta) + ' 🩸*.');
  }

  const listaM = TABELA_RR[balas];
  const lucro1 = listaM[0];
  const maxRod = 6 - balas;
  salvarDb(db);

  if (maxRod === 1) {
    const lucro = Math.floor(aposta * lucro1);
    user.sangue += aposta + lucro;
    salvarDb(db);
    return responder('🔫 *CLICK!* Sobreviveu às *5 balas*!\n🏆 *Lucro (+550%):* *+' + fmtNum(lucro) + ' 🩸*!');
  }

  SESSOES_RR.set(chaveRR, { aposta, balas, rodada: 1, lucroAtual: lucro1 });
  return responder(
    '🔫 *CLICK!* Câmara 1 vazia! (' + balas + '/6 balas)\n' +
    '📈 *Lucro atual (+' + Math.round(lucro1 * 100) + '%):* *+' + fmtNum(Math.floor(aposta * lucro1)) + ' 🩸*\n' +
    '🔥 *Próxima rodada (2/' + maxRod + '):* *+' + Math.round(listaM[1] * 100) + '%*\n' +
    '👉 Responda *1* (*' + p + 'puxar*) para continuar ou *2* (*' + p + 'sacar*) para pegar!'
  );
}

module.exports = { comandoRoletaPro };
