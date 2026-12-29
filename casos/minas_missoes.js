const { lerDbRapido: _lerCache, salvarDbRapido: _salvarCache } = require("./cache_db");
const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return lerDbRapido(); }
function salvarDb(db) { salvarDbRapido(db); }

const JOGOS_MINAS = new Map();

function renderTabuleiro(abertas, bombaPos, revelar) {
  let out = '';
  for (let i = 1; i <= 9; i++) {
    if (revelar && bombaPos.has(i)) out += '💣 ';
    else if (abertas.has(i)) out += '💎 ';
    else out += '[' + i + '] ';
    if (i % 3 === 0) out += '\n';
  }
  return out.trim();
}

async function comandoMinasMissoes({ from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo;
  const chave = from + '_' + remetente;

  // ==========================================================
  // 1. CAMPO MINADO (*minas [valor/%] [1..5 bombas] | *cavar [1..9] | *sacarminas)
  // ==========================================================
  if (comando === 'minas' || comando === 'campominado') {
    const db = lerDb();
    if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');
    const user = db[remetente];
    const aposta = parseValorAposta(args[0], user.sangue || 0);
    const qtdBombas = Math.min(6, Math.max(3, parseInt(args[1], 10) || 3));

    if (!aposta || aposta < 20 || aposta > (user.sangue || 0)) {
      return responder('💣 Use: *' + p + 'minas [valor, %, ½ ou tudo] [3 a 6 bombas]*\nEx: *' + p + 'minas 500 3*');
    }

    user.sangue -= aposta;
    salvarDb(db);

    const bombas = new Set();
    while (bombas.size < qtdBombas) bombas.add(crypto.randomInt(1, 10));

    JOGOS_MINAS.set(chave, { aposta, qtdBombas, bombas, abertas: new Set(), mult: 1.0 });
    return responder(
      '💣 *CAMPO MINADO INICIADO!* (' + qtdBombas + ' bomba(s))\n\n' +
      renderTabuleiro(new Set(), bombas, false) + '\n\n' +
      '👉 Digite *' + p + 'cavar [1 a 9]* para abrir uma casa!'
    );
  }

  if (comando === 'cavar') {
    const j = JOGOS_MINAS.get(chave);
    if (!j) return responder('ℹ️ Nenhum Campo Minado ativo. Inicie com *' + p + 'minas [valor]*!');
    const casa = parseInt(args[0], 10);
    if (!casa || casa < 1 || casa > 9 || j.abertas.has(casa)) {
      return responder('⚠️ Escolha um número livre de *1 a 9*!');
    }

    const db = lerDb();
    const user = db[remetente];

    if (j.bombas.has(casa)) {
      JOGOS_MINAS.delete(chave);
      user.derrotasSeguidas = (user.derrotasSeguidas || 0) + 1;
      user.vitoriasSeguidas = 0;
      salvarDb(db);
      return responder(
        '💥 *CABUM!! VOCÊ PISOU NUMA MINA!*\n\n' +
        renderTabuleiro(j.abertas, j.bombas, true) + '\n\n' +
        '💀 Perdeu *-' + fmtNum(j.aposta) + ' 🩸*!'
      );
    }

    j.abertas.add(casa);
    const fator = 1 + (j.qtdBombas * 0.14);
    j.mult = Number((j.mult * fator).toFixed(2));
    const ganhoAtual = Math.floor(j.aposta * j.mult);

    if (j.abertas.size >= 9 - j.qtdBombas) {
      JOGOS_MINAS.delete(chave);
      user.sangue = (user.sangue || 0) + ganhoAtual;
      user.vitoriasSeguidas = (user.vitoriasSeguidas || 0) + 1;
      user.derrotasSeguidas = 0;
      salvarDb(db);
      return responder(
        '🏆 *LIMPOU O TABULEIRO INTEIRO!*\n\n' +
        renderTabuleiro(j.abertas, j.bombas, true) + '\n\n' +
        '🩸 *Prêmio Máximo (' + j.mult + 'x):* *+' + fmtNum(ganhoAtual) + ' 🩸*!'
      );
    }

    return responder(
      '💎 *CASA SEGURA!* (Multiplicador: *' + j.mult + 'x*)\n\n' +
      renderTabuleiro(j.abertas, j.bombas, false) + '\n\n' +
      '💰 *Valor atual:* *' + fmtNum(ganhoAtual) + ' 🩸*\n' +
      '👉 Digite *' + p + 'cavar [1-9]* para arriscar mais ou *' + p + 'sacarminas* para pegar!'
    );
  }

  if (comando === 'sacarminas') {
    const j = JOGOS_MINAS.get(chave);
    if (!j || j.abertas.size === 0) return responder('⚠️ Abra pelo menos 1 casa com *' + p + 'cavar [1-9]* antes de sacar!');
    JOGOS_MINAS.delete(chave);
    const db = lerDb();
    const user = db[remetente];
    const total = Math.floor(j.aposta * j.mult);
    user.sangue = (user.sangue || 0) + total;
    user.vitoriasSeguidas = (user.vitoriasSeguidas || 0) + 1;
    user.derrotasSeguidas = 0;
    salvarDb(db);
    return responder('💰 *SAQUE NO CAMPO MINADO (' + j.mult + 'x)!*\n🩸 *Recebido:* *+' + fmtNum(total) + ' 🩸*\n🏦 *Saldo:* *' + fmtNum(user.sangue) + ' 🩸*');
  }

  // ==========================================================
  // 2. MISSÕES DIÁRIAS (*missoes | *resgatarmissoes)
  // ==========================================================
  if (comando === 'missoes' || comando === 'missões' || comando === 'resgatarmissoes') {
    const db = lerDb();
    if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');
    const user = db[remetente];
    const hoje = new Date().toISOString().slice(0, 10);

    if (user.missaoDia !== hoje) {
      user.missaoDia = hoje;
      user.missaoResgatada = false;
      user.missaoVitoriasInicio = user.vitoriasSeguidas || 0;
      user.missaoNivelInicio = user.nivel || 1;
      salvarDb(db);
    }

    const vitHoje = user.vitDiaData === hoje ? Number(user.vitoriasDia || 0) : Number(user.vitoriasSeguidas || 0);
    const pegouDiario = user.ultimoDiario && new Date(user.ultimoDiario).toISOString().slice(0, 10) === hoje;
    const c1 = pegouDiario;
    const c2 = vitHoje >= 2;
    const c3 = Boolean(user.cla);

    if (comando === 'resgatarmissoes') {
      if (user.missaoResgatada) return responder('✅ Você já resgatou a recompensa das missões de hoje!');
      if (!c1 || !c2 || !c3) return responder('⏳ Complete todas as 3 missões primeiro! Veja em *' + p + 'missoes*.');
      user.missaoResgatada = true;
      user.sangue = (user.sangue || 0) + 5000;
      user.xp = (user.xp || 0) + 300;
      salvarDb(db);
      return responder('🎉 *MISSÕES DIÁRIAS CONCLUÍDAS!*\n🩸 *Prêmio:* *+5.000 🩸* + *300 XP*!');
    }

    return responder(
      '📜 *MISSÕES DIÁRIAS (' + hoje + ')*\n\n' +
      (c1 ? '✅' : '⬜') + ' 1. Coletar a oferenda diária (*' + p + 'diario*)\n' +
      (c2 ? '✅' : '⬜') + ' 2. Vencer 2 apostas/jogos hoje (' + Math.min(2, vitHoje) + '/2)\n' +
      (c3 ? '✅' : '⬜') + ' 3. Pertencer a um Clã (*' + p + 'cla*)\n\n' +
      '🎁 *Recompensa:* *+5.000 🩸* + *300 XP*\n' +
      (user.missaoResgatada ? '✅ _Já resgatada hoje!_' : '👉 Complete tudo e digite *' + p + 'resgatarmissoes*!')
    );
  }

  return false;
}

module.exports = { comandoMinasMissoes };
