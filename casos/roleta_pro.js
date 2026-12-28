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

function renderTambor(rodadasVazias) {
  const slots = [];
  for (let i = 0; i < 6; i++) slots.push(i < rodadasVazias ? '💨' : '❓');
  return '[ ' + slots.join(' | ') + ' ]';
}

function aplicarDerrotaRR(user, aposta) {
  let extra = '';
  let devolvido = 0;
  if ((user.pactos || 0) > 0) {
    user.pactos -= 1;
    devolvido += Math.floor(aposta * 0.5);
    extra += '\n📜 *Pacto de Sangue* devolveu *+' + fmtNum(devolvido) + ' 🩸*!';
  }
  const eq = Array.isArray(user.petsEquipados) ? user.petsEquipados : [];
  if (eq.some(x => x.id === 'banshee')) {
    const rec = Math.floor((aposta - devolvido) * 0.15);
    devolvido += rec;
    extra += '\n👻 *Banshee* recuperou *+' + fmtNum(rec) + ' 🩸*!';
  }
  user.sangue = (user.sangue || 0) + devolvido;
  if (user.sangue === 0) user.vezesZerado = (user.vezesZerado || 0) + 1;
  user.totalApostas = (user.totalApostas || 0) + 1;
  user.derrotasSeguidas = (user.derrotasSeguidas || 0) + 1;
  user.vitoriasSeguidas = 0;
  user.jackpotsSeguidos = 0;
  return extra;
}

function aplicarVitoriaRR(user, aposta, lucroAtual) {
  let bonusPct = 0;
  const eq = Array.isArray(user.petsEquipados) ? user.petsEquipados : [];
  if (eq.some(x => x.id === 'ceifador')) bonusPct += 25;
  if (eq.some(x => x.id === 'dragao')) bonusPct += 15;
  const lucro = Math.floor(aposta * lucroAtual * (1 + bonusPct / 100));
  user.sangue = (user.sangue || 0) + aposta + lucro;
  user.totalApostas = (user.totalApostas || 0) + 1;
  user.vitoriasSeguidas = (user.vitoriasSeguidas || 0) + 1;
  user.derrotasSeguidas = 0;
  user.rrSobrevividas = (user.rrSobrevividas || 0) + 1;
  return { lucro, bonusPct };
}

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
        const { lucro, bonusPct } = aplicarVitoriaRR(user, ses.aposta, ses.lucroAtual);
        salvarDb(db);
        return responder(
          '💰 ━━「 *SAQUE NA ROLETA* 」━━ 💰\n\n' +
          '🔫 *Tambor:* ' + renderTambor(ses.rodada) + '\n' +
          '📈 *Lucro (+' + Math.round(ses.lucroAtual * 100) + '%):* *+' + fmtNum(lucro) + ' 🩸*' + (bonusPct ? ' _(+' + bonusPct + '% pet)_' : '') + '\n' +
          '🏦 *Novo Saldo:* *' + fmtNum(user.sangue) + ' 🩸*'
        );
      }

      const camarasRest = 6 - ses.rodada;
      if (crypto.randomInt(1, camarasRest + 1) <= ses.balas) {
        SESSOES_RR.delete(chaveRR);
        const extra = aplicarDerrotaRR(user, ses.aposta);
        salvarDb(db);
        return responder(
          '💥 ━━「 *BANG!! DISPAROU!* 」━━ 💥\n\n' +
          '🔫 *Câmara ' + (ses.rodada + 1) + '/6:* A bala de prata estava aqui!\n' +
          '💀 *Perdeu:* *-' + fmtNum(ses.aposta) + ' 🩸*' + extra + '\n' +
          '🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*'
        );
      }

      ses.rodada += 1;
      const listaM = TABELA_RR[ses.balas];
      ses.lucroAtual = listaM[ses.rodada - 1];
      const maxRod = 6 - ses.balas;

      if (ses.rodada >= maxRod) {
        SESSOES_RR.delete(chaveRR);
        const { lucro, bonusPct } = aplicarVitoriaRR(user, ses.aposta, ses.lucroAtual);
        salvarDb(db);
        return responder(
          '🔥 ━━「 *SOBREVIVEU A TUDO!* 」━━ 🔥\n\n' +
          '🔫 *Tambor:* ' + renderTambor(ses.rodada) + '\n' +
          '🏆 *Lucro Máximo (+' + Math.round(ses.lucroAtual * 100) + '%):* *+' + fmtNum(lucro) + ' 🩸*' + (bonusPct ? ' _(+' + bonusPct + '% pet)_' : '') + '\n' +
          '🏦 *Novo Saldo:* *' + fmtNum(user.sangue) + ' 🩸*'
        );
      }

      const riscoProx = Math.round((ses.balas / (6 - ses.rodada)) * 100);
      return responder(
        '🔫 *CLICK!* Câmara ' + ses.rodada + ' vazia! (' + ses.balas + '/6 balas)\n' +
        renderTambor(ses.rodada) + '\n\n' +
        '📈 *Lucro atual (+' + Math.round(ses.lucroAtual * 100) + '%):* *+' + fmtNum(Math.floor(ses.aposta * ses.lucroAtual)) + ' 🩸*\n' +
        '⚠️ *Risco do próximo tiro:* *' + riscoProx + '%*\n' +
        '🔥 *Próxima rodada (' + (ses.rodada + 1) + '/' + maxRod + '):* *+' + Math.round(listaM[ses.rodada] * 100) + '%*\n\n' +
        '👉 Responda *1* (*' + p + 'puxar*) para arriscar ou *2* (*' + p + 'sacar*) para garantir!'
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
    return responder('🔫 Use: *' + p + 'rr [valor/%/fração] [balas 1-5 ou aleatorio]*\nEx: *' + p + 'rr 50% 1* ou *' + p + 'rrtudo 1*');
  }

  const argB = (comando === 'rrtudo' ? args[0] : args[1]) || '1';
  const balas = /aleat|rand/i.test(argB) ? crypto.randomInt(1, 6) : Math.min(5, Math.max(1, parseInt(argB, 10) || 1));

  user.sangue -= aposta;
  if (crypto.randomInt(1, 7) <= balas) {
    const extra = aplicarDerrotaRR(user, aposta);
    salvarDb(db);
    return responder(
      '💥 ━━「 *BANG!! NA 1ª CÂMARA!* 」━━ 💥\n\n' +
      '🔫 *Tambor:* [ 💥 | ❓ | ❓ | ❓ | ❓ | ❓ ] (' + balas + '/6 balas)\n' +
      '💀 *Perdeu:* *-' + fmtNum(aposta) + ' 🩸*' + extra + '\n' +
      '🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*'
    );
  }

  const listaM = TABELA_RR[balas];
  const lucro1 = listaM[0];
  const maxRod = 6 - balas;

  if (maxRod === 1) {
    const { lucro, bonusPct } = aplicarVitoriaRR(user, aposta, lucro1);
    salvarDb(db);
    return responder(
      '🔫 *CLICK!* Sobreviveu às *5 balas*!\n' +
      '🏆 *Lucro (+550%):* *+' + fmtNum(lucro) + ' 🩸*' + (bonusPct ? ' _(+' + bonusPct + '% pet)_' : '') + '!\n' +
      '🏦 *Novo Saldo:* *' + fmtNum(user.sangue) + ' 🩸*'
    );
  }

  salvarDb(db);
  const riscoProx = Math.round((balas / 5) * 100);
  SESSOES_RR.set(chaveRR, { aposta, balas, rodada: 1, lucroAtual: lucro1 });

  return responder(
    '🔫 *CLICK!* Câmara 1 vazia! (' + balas + '/6 balas)\n' +
    renderTambor(1) + '\n\n' +
    '📈 *Lucro atual (+' + Math.round(lucro1 * 100) + '%):* *+' + fmtNum(Math.floor(aposta * lucro1)) + ' 🩸*\n' +
    '⚠️ *Risco do próximo tiro:* *' + riscoProx + '%*\n' +
    '🔥 *Próxima rodada (2/' + maxRod + '):* *+' + Math.round(listaM[1] * 100) + '%*\n\n' +
    '👉 Responda *1* (*' + p + 'puxar*) para continuar ou *2* (*' + p + 'sacar*) para pegar!'
  );
}

module.exports = { comandoRoletaPro };
