const fs = require('fs');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';

function somenteDonoOuBot(msg, remetente) {
  if (msg?.key?.fromMe === true) return true;
  const numRem = (remetente || '').split('@')[0].split(':')[0].replace(/\D/g, '');
  const numDono = String(config.numeroDono || '').replace(/\D/g, '');
  return Boolean(numRem && numDono && (numRem === numDono || numRem.endsWith(numDono) || numDono.endsWith(numRem)));
}

async function comandoContasCorreio({ sock, from, remetente, msg, comando, args, texto, responder, reagir }) {
  const p = config.prefixo;

  // ==========================================================
  // 1. *contas / *saldos — Lista @ de todos com sangue (Dono/Bot)
  // ==========================================================
  if (comando === 'contas' || comando === 'saldos' || comando === 'listarsangue') {
    if (!somenteDonoOuBot(msg, remetente)) {
      return responder('🔱 *Acesso Negado!* Comando exclusivo do Dono e do Bot.');
    }
    if (!fs.existsSync(caminhoDb)) return responder('📭 Nenhum usuário registrado ainda.');
    const db = JSON.parse(fs.readFileSync(caminhoDb, 'utf8'));
    const lista = Object.entries(db)
      .filter(([jid, u]) => jid && jid.includes('@') && (u?.sangue || 0) > 0)
      .sort((a, b) => (b[1].sangue || 0) - (a[1].sangue || 0));

    if (!lista.length) return responder('📭 Ninguém possui sangue registrado no momento.');

    const mentions = [];
    let out = '🔱 *AUDITORIA DE CONTAS COM SANGUE (' + lista.length + ')*\n\n';
    lista.forEach(([jid, u], i) => {
      const cleanJid = jid.split(':')[0];
      mentions.push(cleanJid);
      out += '*' + (i + 1) + '.* @' + cleanJid.split('@')[0] + ' — *' + fmtNum(u.sangue) + ' 🩸*\n';
    });

    await sock.sendMessage(from, { text: out.slice(0, 3900), mentions }, { quoted: msg });
    return true;
  }

  // ==========================================================
  // 2. *correio — Mensagem anônima para PV (@ ou 55...) ou Grupo
  // ==========================================================
  if (comando === 'correio' || comando === 'anonimo') {
    const rawMsg = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
    const corpo = rawMsg.replace(/^\S+\s*/, '').trim();

    if (!corpo) {
      return responder(
        '💌 *CORREIO ANÔNIMO*\n\n' +
        '1️⃣ *Para o PV de alguém (por @ ou número):*\n' +
        '   • *' + p + 'correio @usuario Sua mensagem*\n' +
        '   • *' + p + 'correio 5592999999999 Sua mensagem*\n\n' +
        '2️⃣ *Para um Grupo (pelo nome):*\n' +
        '   • *' + p + 'correio grupo Nome do Grupo | Sua mensagem*'
      );
    }

    // Caso A: Enviar para um Grupo pelo nome (*correio grupo Nome | Mensagem)
    if (/^grupo\s+/i.test(corpo)) {
      const semPrefix = corpo.replace(/^grupo\s+/i, '');
      const sep = semPrefix.indexOf('|');
      if (sep === -1) {
        return responder('⚠️ Separe o nome do grupo e a mensagem com *|*\nEx: *' + p + 'correio grupo Tropa da Noite | Oi gente!*');
      }
      const nomeBusca = semPrefix.slice(0, sep).trim().toLowerCase();
      const recado = semPrefix.slice(sep + 1).trim();
      if (!nomeBusca || !recado) return responder('⚠️ Informe o nome do grupo e a mensagem!');

      try {
        const grupos = await sock.groupFetchAllParticipating();
        const achado = Object.values(grupos).find(g => (g.subject || '').toLowerCase().includes(nomeBusca));
        if (!achado) return responder('❌ Não encontrei nenhum grupo com o nome *"' + nomeBusca + '"*.');

        await sock.sendMessage(achado.id, {
          text: '💌 *CORREIO ANÔNIMO RECEBIDO NO GRUPO!*\n\n📝 _"' + recado + '"_'
        });
        await reagir('✅');
        return responder('✅ Mensagem anônima entregue no grupo *' + achado.subject + '*!');
      } catch {
        return responder('❌ Não consegui enviar para esse grupo agora.');
      }
    }

    // Caso B: Enviar para PV (por @mencionado, mensagem respondida ou número 55...)
    const mentioned = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const quotedPart = msg?.message?.extendedTextMessage?.contextInfo?.participant;
    let alvoJid = mentioned || quotedPart || null;
    let recadoPv = corpo;

    if (mentioned) {
      recadoPv = corpo.replace(/@\d+/g, '').trim();
    } else if (!alvoJid) {
      const mNum = corpo.match(/^@?(\d{10,15})\s+([\s\S]+)$/);
      if (mNum) {
        alvoJid = mNum[1] + '@s.whatsapp.net';
        recadoPv = mNum[2].trim();
      }
    }

    if (!alvoJid || !recadoPv) {
      return responder('⚠️ Marque alguém (@u) ou digite o número com DDD (ex: *' + p + 'correio 5592999999999 Oi!*)');
    }

    try {
      await sock.sendMessage(alvoJid, {
        text: '💌 *VOCÊ RECEBEU UM CORREIO ANÔNIMO!*\n\n📝 _"' + recadoPv + '"_'
      });
      await reagir('💌');
      return responder('✅ Correio anônimo enviado no privado com sucesso!');
    } catch {
      return responder('❌ Não consegui entregar a mensagem no privado desse número.');
    }
  }

  return false;
}

module.exports = { comandoContasCorreio };
