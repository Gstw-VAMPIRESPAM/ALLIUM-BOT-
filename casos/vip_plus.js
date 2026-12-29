const { lerDbRapido, salvarDbRapido } = require('./cache_db');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const CD_BONUS_VIP = new Map();

function ehVipOuDono(remetente) {
  const num = (remetente || '').replace(/\D/g, '');
  if (!num) return false;
  try {
    const cfg = require('../config');
    const dono = (cfg.numeroDono || cfg.dono || '').replace(/\D/g, '');
    if (dono && num.includes(dono)) return true;
    if (Array.isArray(cfg.vips) && cfg.vips.some(v => String(v).replace(/\D/g, '') === num)) return true;
  } catch {}
  try {
    for (const arq of fs.readdirSync('./dados')) {
      if (!arq.endsWith('.json')) continue;
      const txt = fs.readFileSync('./dados/' + arq, 'utf8');
      if (txt.includes(num)) {
        const j = JSON.parse(txt);
        if (Array.isArray(j) && j.some(x => String(x).replace(/\D/g, '') === num)) return true;
        if (j && typeof j === 'object') {
          const u = j[remetente] || j[num + '@s.whatsapp.net'] || j[num];
          if (u && (u.vip === true || u.isVip === true || (typeof u.vipExpira === 'number' && u.vipExpira > Date.now()))) return true;
          if (Array.isArray(j.vips) && j.vips.some(v => String(v).replace(/\D/g, '') === num)) return true;
        }
      }
    }
  } catch {}
  return false;
}

async function comandoVipPlus({ sock, from, remetente, msg, comando, responder, reagir }) {
  const cmdsVip = ['voz', 'falar', 'bonusvip', 'diariovip', 'sortear'];
  if (!cmdsVip.includes(comando)) return false;

  const userJid = (remetente || from).split(':')[0];
  if (!ehVipOuDono(userJid)) {
    return responder('👑 *Recurso Exclusivo VIP!*\nEsse comando está liberado apenas para membros *VIP* do bot.');
  }

  const rawMsg = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '';
  const arg = (rawMsg ? rawMsg.replace(/^\S+\s*/, '') : '').trim();

  // 1. *voz [idioma] [texto] — TTS VIP em qualquer idioma
  if (comando === 'voz' || comando === 'falar') {
    const partes = arg.split(/\s+/);
    const lang = (partes[0] || 'pt').toLowerCase().slice(0, 2);
    const frase = partes.slice(1).join(' ') || arg;
    if (!frase) return responder('🎙️ Use: *' + '*voz pt Olá pessoal* ou *' + '*voz de Guten Tag*');
    await reagir('🎙️');
    try {
      const proto = 'https:/' + '/';
      const u = proto + 'translate.google' + '.com/translate_tts?ie=UTF-8&q=' + encodeURIComponent(frase.slice(0, 200)) + '&tl=' + lang + '&client=tw-ob';
      const out = path.join('./dados', 'vipvoz_' + Date.now() + '.mp3');
      execFileSync('curl', ['-4', '-s', '-L', '-k', '-A', 'Mozilla/5.0', u, '-o', out]);
      await sock.sendMessage(from, { audio: fs.readFileSync(out), mimetype: 'audio/mpeg', ptt: true }, { quoted: msg });
      fs.unlinkSync(out);
      return true;
    } catch { return responder('❌ Não consegui gerar o áudio agora.'); }
  }

  // 2. *bonusvip / *diariovip — Soma +2.500 🩸 reais na carteira VIP
  if (comando === 'bonusvip' || comando === 'diariovip') {
    const agora = Date.now();
    const ult = CD_BONUS_VIP.get(userJid) || 0;
    if (agora - ult < 24 * 60 * 60 * 1000) {
      const h = Math.ceil((24 * 60 * 60 * 1000 - (agora - ult)) / 3600000);
      return responder('⏳ Você já resgatou seu *Bônus Diário VIP* hoje! Volte em *' + h + 'h*.');
    }
    CD_BONUS_VIP.set(userJid, agora);

    let novoSaldo = 2500;
    try {
      const dbPath = './dados/usuarios.json';
      const db = fs.existsSync(dbPath) ? JSON.parse(fs.readFileSync(dbPath, 'utf8')) : {};
      const chaveDb = db[remetente] ? remetente : (db[userJid] ? userJid : remetente);
      if (!db[chaveDb]) db[chaveDb] = { nome: 'VIP', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
      db[chaveDb].sangue = (db[chaveDb].sangue || 0) + 2500;
      novoSaldo = db[chaveDb].sangue;
      salvarDbRapido(db);
    } catch {}

    return responder(
      '👑 *BÔNUS DIÁRIO VIP RESGATADO!*\n\n' +
      '🩸 Você recebeu *+2.500 Gotas de Sangue*!\n' +
      '💰 *Saldo atual:* *' + novoSaldo.toLocaleString('pt-BR') + ' 🩸*'
    );
  }

  // 3. *sortear [op1, op2, op3]
  if (comando === 'sortear') {
    const itens = arg.split(',').map(x => x.trim()).filter(Boolean);
    if (itens.length < 2) return responder('🎲 Separe as opções por vírgula! Ex: *' + '*sortear Pizza, Hambúrguer, Sushi*');
    const escolhido = itens[Math.floor(Math.random() * itens.length)];
    return responder('👑 *SORTEIO VIP:*\n\n🏆 Resultado: *' + escolhido + '*');
  }

  return false;
}

module.exports = { comandoVipPlus };
