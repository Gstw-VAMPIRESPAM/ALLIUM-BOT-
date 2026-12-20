const fs = require('fs');
const config = require('../config');
const caminhoCfg = './dados/config_ativa.json';

function lerConfig() {
  if (!fs.existsSync(caminhoCfg)) {
    fs.writeFileSync(caminhoCfg, JSON.stringify({ pv: {}, interativo: {} }, null, 2));
  }
  return JSON.parse(fs.readFileSync(caminhoCfg));
}

function salvarConfig(dados) {
  fs.writeFileSync(caminhoCfg, JSON.stringify(dados, null, 2));
}

async function comandosSistema(sock, msg, comando, args, texto, from, remetente, responder, reagir) {
  const cfg = lerConfig();

  if (comando === 'pv' || comando === 'privado') {
    await reagir('🧄');
    cfg.pv[remetente] = !cfg.pv[remetente];
    salvarConfig(cfg);
    const estado = cfg.pv[remetente] ? 'ATIVADO ✅ (Downloads irão para seu PV)' : 'DESATIVADO ❌ (Downloads no chat atual)';
    await responder('📩 *Modo Privado:* ' + estado);
    return true;
  }

  if (comando === 'interativo') {
    await reagir('🧄');
    cfg.interativo[from] = !cfg.interativo[from];
    salvarConfig(cfg);
    const estado = cfg.interativo[from] ? 'LIGADO 🦇' : 'DESLIGADO ⚰️';
    await responder('🗣️ *Modo Interativo:* ' + estado + ' (salvo permanentemente!)');
    return true;
  }

  return false;
}

async function respostaInterativa(sock, msg, from, body) {
  return;
  const cfg = lerConfig();
  if (!cfg.interativo[from]) return;
  const txt = body.toLowerCase();

  if (txt === 'allium' || txt === 'bot') {
    await sock.sendMessage(from, { text: '🦇 *Chamou?* Digite *' + config.prefixo + 'menu* para ver meus poderes!' }, { quoted: msg });
  } else if (txt.includes('alho')) {
    await sock.sendMessage(from, { text: '🧄 *Cuidado com o alho!* Ele queima vampiros desavisados...' }, { quoted: msg });
  } else if (txt.includes('bom dia') || txt.includes('boa noite')) {
    await sock.sendMessage(from, { text: '🩸 *Saudações das sombras!*' }, { quoted: msg });
  }
}

module.exports = { lerConfig, salvarConfig, comandosSistema, respostaInterativa };
