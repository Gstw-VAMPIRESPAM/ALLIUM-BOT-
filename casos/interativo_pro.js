const { perguntarIA } = require('./chaves_ia');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const config = require('../config');
const { lerConfig } = require('./sistema');

const HIST_CHAT = new Map();
let idxKeyInt = 0;

function chamarGeminiMultimodal(parts) {
  const keys = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || process.env.API_KEY || '')
    .split(',').map(k => k.trim()).filter(Boolean);
  if (!keys.length) throw new Error('Sem GEMINI_API_KEY');

  const proto = 'https:' + '//';
  const payload = JSON.stringify({ contents: [{ role: 'user', parts }] });
  const tmp = path.join('./dados', 'int_gem_' + Date.now() + '.json');
  fs.writeFileSync(tmp, payload);

  try {
    for (let i = 0; i < keys.length; i++) {
      const key = keys[(idxKeyInt + i) % keys.length];
      const url = proto + 'generativelanguage.googleapis.' + 'com/v1beta/models/gemini-2.5-flash:generateContent?key=' + key;
      try {
        const out = execFileSync('curl', [
          '-4', '-s', '-k', '--max-time', '20',
          '-H', 'Content-Type: application/json',
          '-X', 'POST', '--data-binary', '@' + tmp, url
        ], { encoding: 'utf8' });
        const j = JSON.parse(out || '{}');
        const txt = j?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (txt) {
          idxKeyInt = (idxKeyInt + i + 1) % keys.length;
          return txt.trim();
        }
      } catch {}
    }
    throw new Error('Falha nas chaves');
  } finally {
    try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch {}
  }
}

async function respostaInterativaPro(sock, msg, from, body) {
  if (!msg?.message || msg.key?.fromMe) return false;
  const cfg = lerConfig();
  if (!cfg.interativo?.[from]) return false;

  const nomeUser = (msg.pushName || 'Alguém').trim();
  const textoMsg = (body || '').trim();

  // Guarda memória das últimas 8 mensagens do chat para manter contexto real
  if (textoMsg && !textoMsg.startsWith(config.prefixo)) {
    const arr = HIST_CHAT.get(from) || [];
    arr.push(nomeUser + ': ' + textoMsg.slice(0, 200));
    if (arr.length > 8) arr.shift();
    HIST_CHAT.set(from, arr);
  }

  const ctx = msg.message?.extendedTextMessage?.contextInfo;
  const quoted = ctx?.quotedMessage;
  const botNum = (sock.user?.id || '').split(':')[0].split('@')[0];
  const botLid = (sock.user?.lid || '').split(':')[0].split('@')[0];
  const part = (ctx?.participant || '').split(':')[0].split('@')[0];
  const mencoes = ctx?.mentionedJid || [];

  const respondeuBot = Boolean(part && (part === botNum || (botLid && part === botLid)));
  const mencionouBot = mencoes.some(j => (botNum && j.includes(botNum)) || (botLid && j.includes(botLid)));
  const chamouNome = textoMsg.toLowerCase().includes((config.nomeBot || 'allium').toLowerCase());

  if (!respondeuBot && !mencionouBot && !chamouNome) return false;

  const imgAlvo = msg.message?.imageMessage ? msg : (quoted?.imageMessage ? { key: msg.key, message: quoted } : null);
  const figAlvo = msg.message?.stickerMessage ? msg : (quoted?.stickerMessage ? { key: msg.key, message: quoted } : null);
  const audAlvo = msg.message?.audioMessage ? msg : (quoted?.audioMessage ? { key: msg.key, message: quoted } : null);

  const historicoTxt = (HIST_CHAT.get(from) || []).join('\n');
  const instrucao =
    'Você é ' + (config.nomeBot || 'Allium') + ', um assistente e participante inteligente, direto e natural em um chat de WhatsApp brasileiro. ' +
    'Regras: responda de forma coerente, inteligente e objetiva (1 a 3 frases curtas, sem frases bobas, sem falar de vampiros, sem inventar coisas sem sentido). ' +
    'Se houver uma imagem, figurinha ou áudio anexado, analise ou ouça com atenção e responda diretamente sobre o conteúdo.\n\n' +
    'Contexto recente do chat:\n' + historicoTxt + '\n\n' +
    'Mensagem atual de ' + nomeUser + ': ' + (textoMsg || '(enviou mídia)');

  const parts = [{ text: instrucao }];
  const tmpArqs = [];

  try {
    // 1. Se houver Foto
    if (imgAlvo) {
      const buf = await downloadMediaMessage(imgAlvo, 'buffer', {});
      parts.push({ inlineData: { mimeType: 'image/jpeg', data: buf.toString('base64') } });
    }
    // 2. Se houver Figurinha (converte WebP -> PNG para a IA enxergar)
    else if (figAlvo) {
      const id = Date.now();
      const inWebp = path.join('./dados', 'int_fig_' + id + '.webp');
      const outPng = path.join('./dados', 'int_fig_' + id + '.png');
      tmpArqs.push(inWebp, outPng);
      const buf = await downloadMediaMessage(figAlvo, 'buffer', {});
      fs.writeFileSync(inWebp, buf);
      execFileSync('ffmpeg', ['-y', '-i', inWebp, '-vframes', '1', outPng], { timeout: 10000 });
      if (fs.existsSync(outPng)) {
        parts.push({ inlineData: { mimeType: 'image/png', data: fs.readFileSync(outPng).toString('base64') } });
      }
    }
    // 3. Se houver Áudio (a IA ouve o áudio diretamente!)
    else if (audAlvo) {
      const buf = await downloadMediaMessage(audAlvo, 'buffer', {});
      parts.push({ inlineData: { mimeType: 'audio/ogg', data: buf.toString('base64') } });
    }

    const resp = (!imgAlvo && !figAlvo && !audAlvo) ? await perguntarIA(instrucao).catch(() => chamarGeminiMultimodal(parts)) : chamarGeminiMultimodal(parts);
    if (resp) {
      const arr = HIST_CHAT.get(from) || [];
      arr.push((config.nomeBot || 'Allium') + ': ' + resp.slice(0, 200));
      if (arr.length > 8) arr.shift();
      HIST_CHAT.set(from, arr);

      await sock.sendMessage(from, { text: resp }, { quoted: msg });
      return true;
    }
  } catch {
    return false;
  } finally {
    tmpArqs.forEach(f => { try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {} });
  }

  return false;
}

module.exports = { respostaInterativaPro };
