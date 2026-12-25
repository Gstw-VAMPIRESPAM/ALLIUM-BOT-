const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const caminhoTokens = './dados/tokens.json';

function lerTokens() {
  if (!fs.existsSync(caminhoTokens)) fs.writeFileSync(caminhoTokens, JSON.stringify({ chaves: {}, grupos: {} }));
  return JSON.parse(fs.readFileSync(caminhoTokens));
}

function salvarTokens(db) {
  fs.writeFileSync(caminhoTokens, JSON.stringify(db, null, 2));
}

function parseDuracao(str) {
  const s = (str || '').toLowerCase().trim();
  if (['perm', 'permanente', 'eterno', 'vitalicio'].includes(s)) return { perm: true, ms: 0, label: 'PERMANENTE' };
  const m = s.match(/^(\d+)(m|min|h|d)$/);
  if (!m) return null;
  const n = parseInt(m[1]);
  const u = m[2];
  if (u === 'm' || u === 'min') return { perm: false, ms: n * 60000, label: n + ' minuto(s)' };
  if (u === 'h') return { perm: false, ms: n * 3600000, label: n + ' hora(s)' };
  if (u === 'd') return { perm: false, ms: n * 86400000, label: n + ' dia(s)' };
  return null;
}

function formatarRestante(ms) {
  if (ms <= 0) return 'Expirado';
  const d = Math.floor(ms / 86400000);
  const h = Math.floor((ms % 86400000) / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return (d ? d + 'd ' : '') + (h ? h + 'h ' : '') + m + 'm';
}

async function verificarTokensExpirados(sock) {
  const db = lerTokens();
  let mudou = false;
  const agora = Date.now();

  for (const [grupoId, info] of Object.entries(db.grupos || {})) {
    if (!info.permanente && info.expiraEm && agora >= info.expiraEm) {
      try {
        await sock.sendMessage(grupoId, {
          text: '⏳ *LICENÇA EXPIRADA!*\n\nO token temporário deste grupo venceu e não foi renovado.\n🦇 Até a próxima! Peça uma nova chave ao Criador (*' + config.prefixo + 'dono*).'
        });
        await sock.groupLeave(grupoId);
      } catch {}
      delete db.grupos[grupoId];
      mudou = true;
    }
  }
  if (mudou) salvarTokens(db);
}

async function comandosTokens(sock, msg, comando, args, from, isDono, responder, reagir) {
  const p = config.prefixo;
  const cmds = ['criartoken', 'gerartoken', 'ativartoken', 'usartoken', 'renovar', 'statustoken', 'listatokens', 'apagartoken'];
  if (!cmds.includes(comando)) return false;

  const db = lerTokens();

  if (comando === 'criartoken' || comando === 'gerartoken') {
    if (!isDono) {
      await reagir('🚫');
      return responder('🚫 *Apenas o Criador pode gerar tokens!*');
    }
    const dur = parseDuracao(args[0]);
    if (!dur) {
      return responder('🔑 Use:\n• *' + p + 'criartoken permanente*\n• *' + p + 'criartoken 7d* (dias)\n• *' + p + 'criartoken 12h* (horas)\n• *' + p + 'criartoken 30m* (minutos)');
    }
    const codigo = 'ALLIUM-' + crypto.randomBytes(3).toString('hex').toUpperCase();
    db.chaves[codigo] = { permanente: dur.perm, ms: dur.ms, label: dur.label, usada: false };
    salvarTokens(db);
    await reagir('🔑');
    return responder('🔑 *TOKEN GERADO COM SUCESSO!*\n\n🎫 *Chave:* `' + codigo + '`\n⏳ *Validade:* *' + dur.label + '*\n\n👉 Envie no grupo desejado: *' + p + 'ativartoken ' + codigo + '*');
  }

  if (comando === 'ativartoken' || comando === 'usartoken' || comando === 'renovar') {
    if (!from.endsWith('@g.us')) return responder('🔑 Este comando deve ser usado dentro de um grupo!');
    const codigo = (args[0] || '').toUpperCase().trim();
    const chave = db.chaves[codigo];
    if (!codigo || !chave) {
      await reagir('❌');
      return responder('❌ Token inválido ou inexistente! Peça uma chave ao Criador (*' + p + 'dono*).');
    }

    delete db.chaves[codigo];
    const atual = db.grupos[from];

    if (chave.permanente) {
      db.grupos[from] = { permanente: true, expiraEm: null, token: codigo };
      salvarTokens(db);
      await reagir('👑');
      return responder('👑 *LICENÇA PERMANENTE ATIVADA!*\n\n🦇 O *' + config.nomeBot + '* agora está ativo *vitaliciamente* neste grupo!');
    }

    const base = (atual && !atual.permanente && atual.expiraEm > Date.now()) ? atual.expiraEm : Date.now();
    const novoExpira = base + chave.ms;
    db.grupos[from] = { permanente: false, expiraEm: novoExpira, token: codigo };
    salvarTokens(db);
    await reagir('✅');
    return responder('✅ *TOKEN TEMPORÁRIO ATIVADO / RENOVADO!*\n\n⏳ *Adicionado:* ' + chave.label + '\n🕒 *Tempo total restante:* *' + formatarRestante(novoExpira - Date.now()) + '*\n⚠️ _Renove antes de acabar para o bot não sair do grupo!_');
  }

  if (comando === 'statustoken') {
    if (!from.endsWith('@g.us')) return responder('🔑 Use dentro de um grupo!');
    const info = db.grupos[from];
    await reagir('🎫');
    if (!info) return responder('🔓 Este grupo não possui token vinculado no momento.');
    if (info.permanente) return responder('👑 *Status da Licença:* *PERMANENTE (Vitalícia)* ✅');
    return responder('⏳ *Status da Licença:* *TEMPORÁRIA*\n🕒 *Tempo restante:* *' + formatarRestante(info.expiraEm - Date.now()) + '*');
  }

  if (comando === 'listatokens') {
    if (!isDono) return responder('🚫 Apenas o Criador!');
    const livres = Object.entries(db.chaves);
    const ativos = Object.entries(db.grupos);
    let txt = '🔑 *PAINEL DE TOKENS*\n\n*Disponíveis (' + livres.length + '):*\n';
    txt += livres.length ? livres.map(([k, v]) => '• `' + k + '` — ' + v.label).join('\n') : '_Nenhum_';
    txt += '\n\n*Grupos Licenciados (' + ativos.length + '):*\n';
    txt += ativos.length ? ativos.map(([g, v]) => '• ' + g.split('@')[0] + ' — ' + (v.permanente ? 'PERMANENTE' : formatarRestante(v.expiraEm - Date.now()))).join('\n') : '_Nenhum_';
    return responder(txt);
  }

  if (comando === 'apagartoken') {
    if (!isDono) return responder('🚫 Apenas o Criador!');
    const cod = (args[0] || '').toUpperCase().trim();
    if (db.chaves[cod]) { delete db.chaves[cod]; salvarTokens(db); return responder('🗑️ Token `' + cod + '` apagado!'); }
    for (const [g, v] of Object.entries(db.grupos)) {
      if (v.token === cod) { delete db.grupos[g]; salvarTokens(db); return responder('🗑️ Licença `' + cod + '` removida do grupo!'); }
    }
    return responder('❌ Token não encontrado.');
  }

  return false;
}


function grupoTemTokenAtivo(jid) {
  try {
    const arqs = ['./dados/tokens.json', './dados/grupos_tokens.json', './dados/config_bot.json'];
    for (const a of arqs) {
      if (!fs.existsSync(a)) continue;
      const d = JSON.parse(fs.readFileSync(a, 'utf8'));
      const g = d?.[jid] || d?.grupos?.[jid] || d?.ativos?.[jid];
      if (g && (g.ativo === true || (g.expira && Number(g.expira) > Date.now()) || (g.validade && Number(g.validade) > Date.now()))) {
        return true;
      }
      if (Array.isArray(d)) {
        if (d.some(x => (x.grupo === jid || x.jid === jid) && (!x.expira || Number(x.expira) > Date.now()))) return true;
      }
    }
  } catch {}
  return false;
}

module.exports = { grupoTemTokenAtivo, comandosTokens, verificarTokensExpirados };
