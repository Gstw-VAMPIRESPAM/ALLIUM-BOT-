const config = require('../config');
const { lerCfgRapido, salvarCfgRapido } = require('./cache_db');

function lerConfig() { return lerCfgRapido(); }
function salvarConfig(dados) { salvarCfgRapido(dados); }

async function comandosSistema(sock, msg, comando, args, texto, from, remetente, responder, reagir) {
  const cfg = lerConfig();
  if (comando === 'pv' || comando === 'privado') {
    await reagir('🧄');
    const pn = msg.key?.participantAlt || msg.key?.remoteJidAlt || '';
    const novoEstado = !cfg.pv[remetente];
    cfg.pv[remetente] = novoEstado;
    if (pn) cfg.pv[pn] = novoEstado;
    salvarConfig(cfg);
    await responder('📩 *Modo Privado:* ' + (novoEstado ? 'ATIVADO ✅' : 'DESATIVADO ❌'));
    return true;
  }
  if (comando === 'interativo') {
    await reagir('🧄');
    cfg.interativo[from] = !cfg.interativo[from];
    salvarConfig(cfg);
    await responder('🗣️ *Modo Interativo:* ' + (cfg.interativo[from] ? 'LIGADO 🦇' : 'DESLIGADO ⚰️'));
    return true;
  }
  return false;
}

async function respostaInterativa() { return; }
module.exports = { lerConfig, salvarConfig, comandosSistema, respostaInterativa };
