const { grupoTemTokenAtivo } = require('./tokens');
const config = require('../config');
const { lerConfig, salvarConfig } = require('./sistema');

function getAlvo(msg) {
  const ctx = msg.message?.extendedTextMessage?.contextInfo;
  return ctx?.mentionedJid?.[0] || ctx?.participant;
}

async function verificarBloqueiosEMute(sock, msg, from, remetente, isDono, isSubdono) {
  if (comando === 'join' || comando === 'entrar') {
    if (!ehDono && !msg?.key?.fromMe) return responder('🔱 Comando exclusivo do Dono!');
    const _rawJoin = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || args.join(' ') || '').trim();
    const _mCode = _rawJoin.match(/chat\.whatsapp\.com\/(?:invite\/)?([0-9A-Za-z_-]{18,28})/i);
    if (!_mCode || !_mCode[1]) {
      return responder('❌ Envie um link válido do WhatsApp! Ex: *' + config.prefixo + 'join https://whatsapp.com*');
    }
    try {
      const resJoin = await sock.groupAcceptInvite(_mCode[1]);
      const _gJoinId = String(resJoin || '').includes('@g.us') ? resJoin : (resJoin + '@g.us');
      await responder('✅ *Entrei no grupo com sucesso!*');

      if (!grupoTemTokenAtivo(_gJoinId)) {
        const _pref = config.prefixo || '*';
        setTimeout(async () => {
          try {
            await sock.sendMessage(_gJoinId, {
              text:
                '⚠️ *AVISO DE ATIVAÇÃO (30 SEGUNDOS)*\n\n' +
                'Este grupo ainda *não possui um Token ativo* do Allium Bot!\n' +
                '⏳ Vocês têm *30 segundos* para ativar uma chave com *' + _pref + 'ativartoken [CHAVE]*, caso contrário sairei automaticamente do grupo!'
            });
          } catch {}
        }, 1500);

        setTimeout(async () => {
          try {
            if (!grupoTemTokenAtivo(_gJoinId)) {
              await sock.sendMessage(_gJoinId, { text: '⌛ *Tempo esgotado!* Nenhum token foi ativado neste grupo. Saindo automaticamente...' });
              await sock.groupLeave(_gJoinId);
            }
          } catch {}
        }, 31500);
      }
      return true;
    } catch (e) {
      return responder('❌ Não consegui entrar no grupo (link expirado, revogado ou fui removido anteriormente).');
    }
  }

  const cfg = lerConfig();
  if (!cfg.mutados) cfg.mutados = {};
  if (!cfg.bloqueados) cfg.bloqueados = [];

  // Se estiver mutado no grupo e não for Dono/Subdono, apaga a mensagem na hora
  if (from.endsWith('@g.us') && cfg.mutados[from]?.includes(remetente) && !isDono && !isSubdono) {
    try { await sock.sendMessage(from, { delete: msg.key }); } catch {}
    return true;
  }

  // Se estiver bloqueado de usar o bot
  if (cfg.bloqueados.includes(remetente) && !isDono && !isSubdono) {
    return true;
  }

  return false;
}

async function comandosModeracao(sock, msg, comando, args, texto, from, remetente, isDono, isSubdono, responder, reagir) {
  const p = config.prefixo;
  const cfg = lerConfig();
  if (!cfg.vips) cfg.vips = [];
  if (!cfg.mutados) cfg.mutados = {};
  if (!cfg.bloqueados) cfg.bloqueados = [];
  if (!cfg.blacklist) cfg.blacklist = [];

  const isStaff = isDono || isSubdono;
  const alvo = getAlvo(msg);

  // Relatório de grupos do bot
  if (comando === 'grupos') {
    if (!isDono) { await reagir('🚫'); return responder('🚫 *Apenas o Criador pode listar os grupos do bot!*'); }
    if (!isStaff) return responder('🔒 Apenas Dono e Subdonos podem ver este relatório.');
    await reagir('🧄');
    const gruposObj = await sock.groupFetchAllParticipating();
    const lista = Object.values(gruposObj);
    let txt = '🏰 *RELATÓRIO DE GRUPOS DO ' + config.nomeBot.toUpperCase() + '*\n' +
      '📊 *Total de grupos:* ' + lista.length + '\n\n';
    lista.forEach((g, i) => {
      txt += (i + 1) + '️⃣ *' + g.subject + '* (' + (g.participants?.length || 0) + ' membros)\n';
    });
    await responder(txt.trim());
    return true;
  }

  // Entrar em grupo por link (*join)
  if (comando === 'join' || comando === 'entrar') {
    if (!isStaff) return responder('🔒 Apenas Dono e Subdonos podem usar *' + p + 'join*.');
    const link = args[0] || '';
    const partes = link.split('://whatsapp.com');
    const codigo = partes[1] ? partes[1].replaceAll(String.fromCharCode(47), '').trim() : '';
    if (!codigo) return responder('❌ Envie um link válido do WhatsApp! Ex: *' + p + 'join https:...*');

    await reagir('🧄');
    try {
      await sock.groupAcceptInvite(codigo);
      await responder('✅ *' + config.nomeBot + ' entrou no grupo com sucesso!*');
    } catch {
      await reagir('❌');
      await responder('❌ Não foi possível entrar (link inválido, revogado ou aguardando aprovação).');
    }
    return true;
  }

  // Sistema de VIPs
  if (comando === 'addvip') {
    if (!isStaff) return responder('🔒 Apenas Dono e Subdonos podem adicionar VIPs.');
    if (!alvo) return responder('❌ Marque ou responda quem será VIP!');
    if (!cfg.vips.includes(alvo)) cfg.vips.push(alvo);
    salvarConfig(cfg);
    await reagir('💎');
    return responder('💎 *Membro adicionado aos VIPs permanentemente!*');
  }

  if (comando === 'delvip') {
    if (!isStaff) return responder('🔒 Apenas Dono e Subdonos podem remover VIPs.');
    if (!alvo) return responder('❌ Marque ou responda o VIP!');
    cfg.vips = cfg.vips.filter(id => id !== alvo);
    salvarConfig(cfg);
    await reagir('🧄');
    return responder('🗑️ *VIP removido.*');
  }

  // Mute / Desmute no grupo
  if (comando === 'mute' || comando === 'silenciar') {
    if (!from.endsWith('@g.us')) return responder('❌ Só funciona em grupos.');
    if (!isStaff) return responder('🔒 Apenas Dono e Subdonos podem mutar.');
    if (!alvo) return responder('❌ Marque ou responda quem deseja silenciar!');
    if (!cfg.mutados[from]) cfg.mutados[from] = [];
    if (!cfg.mutados[from].includes(alvo)) cfg.mutados[from].push(alvo);
    salvarConfig(cfg);
    await reagir('🔇');
    return responder('🔇 *Usuário silenciado!* Todas as mensagens dele neste grupo serão apagadas automaticamente.');
  }

  if (comando === 'desmute') {
    if (!from.endsWith('@g.us')) return responder('❌ Só funciona em grupos.');
    if (!isStaff) return responder('🔒 Apenas Dono e Subdonos podem desmutar.');
    if (!alvo) return responder('❌ Marque ou responda quem deseja desmutar!');
    cfg.mutados[from] = (cfg.mutados[from] || []).filter(id => id !== alvo);
    salvarConfig(cfg);
    await reagir('🔊');
    return responder('🔊 *Usuário desmutado!*');
  }

  // Bloquear / Desbloquear de usar o bot
  if (comando === 'bloq' || comando === 'bloquear') {
    if (!isStaff) return responder('🔒 Apenas Dono e Subdonos.');
    if (!alvo) return responder('❌ Marque ou responda quem deseja bloquear do bot!');
    if (!cfg.bloqueados.includes(alvo)) cfg.bloqueados.push(alvo);
    salvarConfig(cfg);
    await reagir('🚫');
    return responder('🚫 *Usuário bloqueado!* O bot ignorará todos os comandos dele.');
  }

  if (comando === 'desbloq') {
    if (!isStaff) return responder('🔒 Apenas Dono e Subdonos.');
    if (!alvo) return responder('❌ Marque ou responda quem deseja desbloquear!');
    cfg.bloqueados = cfg.bloqueados.filter(id => id !== alvo);
    salvarConfig(cfg);
    await reagir('🧄');
    return responder('✅ *Usuário desbloqueado!*');
  }

  // Blacklist global (bane automático se entrar em grupos)
  if (comando === 'blacklist') {
    if (!isStaff) return responder('🔒 Apenas Dono e Subdonos.');
    if (!alvo) return responder('❌ Marque ou responda quem vai para a Lista Negra!');
    if (!cfg.blacklist.includes(alvo)) cfg.blacklist.push(alvo);
    salvarConfig(cfg);
    if (from.endsWith('@g.us')) {
      try { await sock.groupParticipantsUpdate(from, [alvo], 'remove'); } catch {}
    }
    await reagir('☠️');
    return responder('☠️ *Adicionado à Blacklist Global!* Será banido automaticamente de qualquer grupo onde o bot for admin.');
  }

  return false;
}

module.exports = { verificarBloqueiosEMute, comandosModeracao };
