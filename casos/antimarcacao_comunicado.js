const config = require('../config');
const { lerCfgRapido, salvarCfgRapido } = require('./cache_db');

const AVISOS_MARCACAO = new Map();

async function verificarAntiMarcacao(sock, msg, from, remetente, isDono, isSubdono) {
  if (!from.endsWith('@g.us') || isDono || isSubdono || msg?.key?.fromMe) return false;
  const cfg = lerCfgRapido();
  if (!cfg.naoMarcar?.[from]) return false;

  const ctx = msg.message?.extendedTextMessage?.contextInfo;
  const botNum = (sock.user?.id || '').split(':')[0].split('@')[0];
  const botLid = (sock.user?.lid || '').split(':')[0].split('@')[0];
  const mencoes = ctx?.mentionedJid || [];
  const part = (ctx?.participant || '').split(':')[0].split('@')[0];

  const marcouBot = mencoes.some(j => (botNum && j.includes(botNum)) || (botLid && j.includes(botLid))) ||
    Boolean(part && ((botNum && part === botNum) || (botLid && part === botLid)));
  if (!marcouBot) return false;

  const chave = from + '_' + remetente;
  const qtd = (AVISOS_MARCACAO.get(chave) || 0) + 1;
  AVISOS_MARCACAO.set(chave, qtd);

  if (qtd === 1) {
    await sock.sendMessage(from, { text: `⚠️ *AVISO 1/3 — NÃO MARQUE O BOT!*\n@${remetente.split('@')[0]}, não é necessário me marcar ou responder minhas mensagens para usar comandos. Na 3ª vez você será ignorado por 1 hora!`, mentions: [remetente] }, { quoted: msg });
    return true;
  }
  if (qtd === 2) {
    await sock.sendMessage(from, { text: `🚨 *AVISO 2/3 — ÚLTIMO AVISO!*\n@${remetente.split('@')[0]}, pare de marcar o bot! Mais 1 marcação e seus comandos serão 100% ignorados por 1 hora!`, mentions: [remetente] }, { quoted: msg });
    return true;
  }

  AVISOS_MARCACAO.delete(chave);
  if (!cfg.punidos) cfg.punidos = {};
  cfg.punidos[remetente] = { ate: Date.now() + 3600000, motivo: 'Marcou o bot 3 vezes (*naomarcar)', por: 'Sistema Anti-Marcação' };
  salvarCfgRapido(cfg);
  await sock.sendMessage(from, { text: `🔇🚫 *PUNIÇÃO APLICADA (3/3)!*\n@${remetente.split('@')[0]} marcou o bot 3 vezes e agora terá *100% dos comandos ignorados por 1 hora*!`, mentions: [remetente] }, { quoted: msg });
  return true;
}

async function comandoAntiMarcacaoComunicado({ sock, from, remetente, msg, comando, args, texto, isDono, isSubdono, responder, reagir }) {
  const p = config.prefixo || '*';
  const cfg = lerCfgRapido();
  if (!cfg.naoMarcar) cfg.naoMarcar = {};

  if (comando === 'naomarcar') {
    if (!from.endsWith('@g.us')) return responder('🚫 Use este comando dentro de um grupo!');
    if (!isDono && !isSubdono) return responder('🛡️ Apenas *Dono* ou *Subdono* podem configurar o *naomarcar*!');
    const opt = String(args[0] || '').toLowerCase();
    const ativar = opt === 'off' || opt === '0' || opt === 'desligar' ? false : true;
    cfg.naoMarcar[from] = ativar;
    salvarCfgRapido(cfg);
    return responder(ativar
      ? '🔕 *Modo Anti-Marcação ATIVADO neste grupo!*\nQuem marcar o bot receberá 2 avisos e na 3ª vez será ignorado por 1 hora.'
      : '🔔 *Modo Anti-Marcação DESATIVADO neste grupo!*');
  }

  if (comando === 'comunicado' || comando === 'comunicadoaqui') {
    if (!isDono && !isSubdono) return responder('🛡️ Apenas *Dono* ou *Subdono* podem enviar comunicados!');
    if (!texto) return responder(`📢 Use: *${p}comunicado [mensagem]* ou *${p}comunicado anonimo [mensagem]*`);
    await reagir('📢');
    const ehAnon = /^anonimo\b/i.test(texto.trim());
    const msgLimpa = ehAnon ? texto.trim().replace(/^anonimo\s*/i, '') : texto.trim();
    const cargo = isDono ? '👑 Dono' : '🛡️ Subdono';
    const autor = ehAnon ? '👑 _Equipe Allium_' : `👤 *${msg?.pushName || "Staff"}* (_${cargo}_)`;
    const banner = `📢 *COMUNICADO OFICIAL — ${config.nomeBot.toUpperCase()}*\n━━━━━━━━━━━━━━━━━━━━━━\n${msgLimpa}\n━━━━━━━━━━━━━━━━━━━━━━\n${autor}`;
    if (comando === 'comunicadoaqui') return responder(banner);
    const grupos = await sock.groupFetchAllParticipating();
    let enviados = 0;
    for (const gId of Object.keys(grupos)) { try { await sock.sendMessage(gId, { text: banner }); enviados++; } catch {} }
    return responder(`✅ *Comunicado oficial enviado para ${enviados} grupo(s)!*`);
  }
  return false;
}

module.exports = { verificarAntiMarcacao, comandoAntiMarcacaoComunicado };
