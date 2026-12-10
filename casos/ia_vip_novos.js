const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

let idxVipIaKey = 0;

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

function chamarGeminiVip(parts) {
  const keys = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || process.env.API_KEY || '')
    .split(',').map(k => k.trim()).filter(Boolean);
  if (!keys.length) throw new Error('Nenhuma GEMINI_API_KEY no .env');

  const proto = 'https:/' + '/';
  const payload = JSON.stringify({ contents: [{ role: 'user', parts }] });
  const tmp = path.join('./dados', 'vipia_' + Date.now() + '.json');
  fs.writeFileSync(tmp, payload);

  let ult = 'Erro na API';
  try {
    for (let i = 0; i < keys.length; i++) {
      const key = keys[(idxVipIaKey + i) % keys.length];
      const url = proto + 'generativelanguage.googleapis' + '.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + key;
      try {
        const out = execFileSync('curl', [
          '-4', '-s', '-k', '--max-time', '25',
          '-H', 'Content-Type: application/json',
          '-X', 'POST',
          '--data-binary', '@' + tmp,
          url
        ], { encoding: 'utf8' });
        const j = JSON.parse(out || '{}');
        const txt = j?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (txt) {
          idxVipIaKey = (idxVipIaKey + i + 1) % keys.length;
          return txt;
        }
        ult = j?.error?.message || 'Limite atingido';
      } catch (e) { ult = e.message; }
    }
    throw new Error(ult);
  } finally {
    try { fs.unlinkSync(tmp); } catch {}
  }
}

async function comandoIaVipNovos({ sock, from, remetente, msg, comando, responder, reagir }) {
  const cmds = ['legenda', 'analisarimg', 'verimg', 'ideia', 'conselho', 'historia'];
  if (!cmds.includes(comando)) return false;

  const userJid = (remetente || from).split(':')[0];
  if (!ehVipOuDono(userJid)) {
    return responder('👑 *Comando de IA Exclusivo VIP!*\nTodos os comandos de Inteligência Artificial são exclusivos para membros *VIP*.');
  }

  const rawMsg = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '';
  const arg = (rawMsg ? rawMsg.replace(/^\S+\s*/, '') : '').trim();
  const quoted = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const imgMsg = quoted?.imageMessage || msg?.message?.imageMessage;

  if (comando === 'legenda') {
    if (!imgMsg) return responder('📸 *Envie ou responda a uma foto* com *' + '*legenda* para a IA criar 3 opções criativas!');
    await reagir('📸');
    try {
      const target = quoted ? { key: msg.key, message: quoted } : msg;
      const buf = await downloadMediaMessage(target, 'buffer', {});
      const resp = chamarGeminiVip([
        { text: 'Analise esta foto e crie 3 opções de legendas criativas em português (1 curta/estilosa, 1 engraçada e 1 reflexiva) com emojis adequados.' },
        { inlineData: { mimeType: 'image/jpeg', data: buf.toString('base64') } }
      ]);
      return responder('📸 *LEGENDAS SUGERIDAS (IA VIP):*\n\n' + resp);
    } catch (e) { return responder('❌ Erro ao analisar foto: ' + e.message); }
  }

  if (comando === 'analisarimg' || comando === 'verimg') {
    if (!imgMsg) return responder('👁️ *Envie ou responda a uma foto* com *' + '*analisarimg [pergunta]*!');
    await reagir('👁️');
    try {
      const target = quoted ? { key: msg.key, message: quoted } : msg;
      const buf = await downloadMediaMessage(target, 'buffer', {});
      const pergunta = arg || 'Descreva detalhadamente o que aparece nesta imagem e responda qualquer texto ou pergunta visível nela.';
      const resp = chamarGeminiVip([
        { text: pergunta },
        { inlineData: { mimeType: 'image/jpeg', data: buf.toString('base64') } }
      ]);
      return responder('👁️ *ANÁLISE DE IMAGEM (IA VIP):*\n\n' + resp);
    } catch (e) { return responder('❌ Erro ao analisar imagem: ' + e.message); }
  }

  if (comando === 'ideia') {
    if (!arg) return responder('💡 Digite o tema! Ex: *' + '*ideia vídeo curto sobre Brawl Stars*');
    await reagir('💡');
    try {
      const resp = chamarGeminiVip([{ text: 'Dê 5 ideias criativas, práticas e originais em português sobre: ' + arg }]);
      return responder('💡 *IDEIAS CRIATIVAS (IA VIP):*\n\n' + resp);
    } catch (e) { return responder('❌ Erro: ' + e.message); }
  }

  if (comando === 'conselho') {
    if (!arg) return responder('🧭 Conte a situação! Ex: *' + '*conselho como organizar meus estudos*');
    await reagir('🧭');
    try {
      const resp = chamarGeminiVip([{ text: 'Aja como um mentor direto e sensato. Dê conselhos práticos e objetivos em português para a seguinte situação: ' + arg }]);
      return responder('🧭 *CONSELHO (IA VIP):*\n\n' + resp);
    } catch (e) { return responder('❌ Erro: ' + e.message); }
  }

  if (comando === 'historia') {
    const tema = arg || 'uma aventura misteriosa na Amazônia';
    await reagir('📖');
    try {
      const resp = chamarGeminiVip([{ text: 'Escreva uma história curta, criativa e envolvente em português sobre: ' + tema }]);
      return responder('📖 *HISTÓRIA (IA VIP):*\n\n' + resp);
    } catch (e) { return responder('❌ Erro: ' + e.message); }
  }

  return false;
}

module.exports = { comandoIaVipNovos, ehVipOuDono };
