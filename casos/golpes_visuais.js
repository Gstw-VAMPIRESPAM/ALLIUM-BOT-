const crypto = require('crypto');
const { lerConfig } = require('./sistema');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const config = require('../config');
const { ehDonoOuBot } = require('./parser_apostas');
const { CATALOGO_HABS } = require('./habilidades_anime');
const { normalizeStickerAudio } = require('../motor-js/convert.js');
const { sendSoundSticker } = require('../motor-js/sound-sticker.js');

const PASTA_FIGS = './dados/golpes_fig';
const MAPA_PATH = './dados/golpes_fig/mapa.json';

function lerMapaFigs() {
  if (!fs.existsSync(MAPA_PATH)) return {};
  return JSON.parse(fs.readFileSync(MAPA_PATH, 'utf8'));
}
function salvarMapaFigs(m) { fs.writeFileSync(MAPA_PATH, JSON.stringify(m, null, 2)); }

function toBuf(val) {
  if (!val) return null;
  if (Buffer.isBuffer(val)) return val;
  if (val instanceof Uint8Array || Array.isArray(val)) return Buffer.from(val);
  if (typeof val === 'object') return Buffer.from(Object.values(val));
  return null;
}
function extrairAssinaturaStk(rawMsg) {
  const m = rawMsg?.ephemeralMessage?.message || rawMsg?.viewOnceMessage?.message || rawMsg?.viewOnceMessageV2?.message || rawMsg;
  const stk = m?.stickerMessage;
  if (!stk) return null;
  const bSha = toBuf(stk.fileSha256);
  const sha = bSha ? bSha.toString('base64') : null;
  const len = Number(stk.fileLength?.low ?? stk.fileLength ?? 0);
  return { sha, len };
}

function gerarWebpWide(inVideo, outWebp) {
  execFileSync('ffmpeg', [
    '-y', '-i', inVideo, '-t', '6',
    '-vf', 'fps=15,scale=512:288:force_original_aspect_ratio=increase,crop=512:288',
    '-vcodec', 'libwebp', '-lossless', '0', '-q:v', '68', '-loop', '0', '-an',
    outWebp
  ], { timeout: 25000 });
}

async function enviarFigDoGolpe(sock, from, cod, quotedMsg) {
  const mapa = lerMapaFigs();
  const info = mapa[cod];
  if (!info || !fs.existsSync(info.webp)) return false;
  try {
    const webpBuf = fs.readFileSync(info.webp);
    let sent;
    if (info.audio && fs.existsSync(info.audio)) {
      sent = await sendSoundSticker(sock, from, { sticker: webpBuf, audio: fs.readFileSync(info.audio), quoted: quotedMsg });
    } else {
      sent = await sock.sendMessage(from, { sticker: webpBuf }, { quoted: quotedMsg });
    }
    const ass = extrairAssinaturaStk(sent?.message);
    if (ass && (ass.sha || ass.len)) {
      mapa[cod].sha = ass.sha || mapa[cod].sha;
      mapa[cod].len = ass.len || mapa[cod].len;
      salvarMapaFigs(mapa);
    }
    return true;
  } catch { return false; }
}

function detectarGolpePorFigurinha(msg) {
  const m = msg?.message?.ephemeralMessage?.message || msg?.message;
  const stk = m?.stickerMessage;
  const ctx = stk?.contextInfo || m?.extendedTextMessage?.contextInfo;
  const quotedPart = ctx?.participant;
  if (!stk || !quotedPart) return null;
  const ass = extrairAssinaturaStk(m);
  if (!ass) return null;
  const mapa = lerMapaFigs();
  const achado = Object.entries(mapa).find(([, v]) => (ass.sha && v.sha === ass.sha) || (ass.len > 0 && v.len === ass.len));
  return achado ? { cod: achado[0], alvoJid: quotedPart, ctx } : null;
}

async function comandoGolpesVisuais({ sock, from, remetente, msg, comando, args, responder, reagir }) {
  const p = config.prefixo || '*';
  const cmds = ['figgolpe', 'salvarfiggolpe', 'verfiggolpes'];
  if (!cmds.includes(comando)) return false;

  const rawQ = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const quoted = rawQ?.ephemeralMessage?.message || rawQ?.viewOnceMessage?.message || rawQ?.viewOnceMessageV2?.message || rawQ;

  if (comando === 'verfiggolpes') {
    const mapa = lerMapaFigs();
    const lista = Object.keys(mapa);
    if (!lista.length) return responder('🎬 Nenhuma figurinha de golpe cadastrada ainda! Use *' + p + 'salvarfiggolpe [CÓD]*.');
    const txt = lista.map(c => '• *' + c + '* — ' + (CATALOGO_HABS[c]?.nome || c) + (mapa[c].audio ? ' 🔊' : '')).join('\n');
    return responder('🎬 *GOLPES COM FIGURINHA CADASTRADA (' + lista.length + ')*\n\n' + txt);
  }

  if (comando === 'figgolpe') {
    const vid = msg?.message?.videoMessage || quoted?.videoMessage || msg?.message?.imageMessage || quoted?.imageMessage;
    if (!vid) return responder('🎬 Envie ou responda a um *vídeo/GIF* com *' + p + 'figgolpe* para criar uma figurinha grande widescreen com som!');
    await reagir('🎬');
    const id = Date.now();
    const inVid = path.join(PASTA_FIGS, 'tmp_' + id + '.mp4');
    const outWebp = path.join(PASTA_FIGS, 'tmp_' + id + '.webp');
    try {
      const target = (msg?.message?.videoMessage || msg?.message?.imageMessage) ? msg : { key: msg.key, message: quoted };
      const buf = await downloadMediaMessage(target, 'buffer', {});
      fs.writeFileSync(inVid, buf);
      gerarWebpWide(inVid, outWebp);
      const webpBuf = fs.readFileSync(outWebp);
      try {
        const norm = await normalizeStickerAudio(buf);
        if (norm?.audio) {
          await sendSoundSticker(sock, from, { sticker: webpBuf, audio: norm.audio, quoted: msg });
          return true;
        }
      } catch {}
      await sock.sendMessage(from, { sticker: webpBuf }, { quoted: msg });
      return true;
    } catch (e) {
      return responder('❌ Erro ao gerar figurinha widescreen: ' + e.message);
    } finally {
      [inVid, outWebp].forEach(f => { try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {} });
    }
  }

  if (comando === 'salvarfiggolpe') {
    const _cfgG = lerConfig();
    const _podeG = ehDonoOuBot(msg, remetente) || (_cfgG.subdonos || []).includes(remetente);
    if (!_podeG) return responder('🔱 Apenas Dono ou Subdonos podem vincular figurinhas aos golpes!');
    const cod = String(args[0] || '').toUpperCase().trim();
    const hab = CATALOGO_HABS[cod];
    if (!hab) return responder('❌ Código inválido! Ex: *' + p + 'salvarfiggolpe J17*');

    const stk = quoted?.stickerMessage;
    const assQ = extrairAssinaturaStk(quoted);
    const vid = msg?.message?.videoMessage || quoted?.videoMessage;
    if (!stk && !vid) return responder('🎬 Responda a uma *figurinha* (ou vídeo) com *' + p + 'salvarfiggolpe ' + cod + '*!');

    await reagir('💾');
    const webpPath = path.join(PASTA_FIGS, cod + '.webp');
    const audPath = path.join(PASTA_FIGS, cod + '.ogg');
    const mapa = lerMapaFigs();

    if (stk) {
      const buf = await downloadMediaMessage({ key: msg.key, message: quoted }, 'buffer', {});
      fs.writeFileSync(webpPath, buf);
      mapa[cod] = { webp: webpPath, audio: fs.existsSync(audPath) ? audPath : null, sha: assQ?.sha || null, len: assQ?.len || 0 };
      salvarMapaFigs(mapa);
      return responder('✅ *Figurinha vinculada ao golpe [' + cod + '] ' + hab.nome + '!*\nAgora ela dispara no *' + p + 'atacar* e também ataca se o jogador enviá-la respondendo alguém!');
    }

    const inVid = path.join(PASTA_FIGS, 'in_' + cod + '.mp4');
    try {
      const target = msg?.message?.videoMessage ? msg : { key: msg.key, message: quoted };
      const buf = await downloadMediaMessage(target, 'buffer', {});
      fs.writeFileSync(inVid, buf);
      gerarWebpWide(inVid, webpPath);
      let temAud = false;
      try {
        const norm = await normalizeStickerAudio(buf);
        if (norm?.audio) { fs.writeFileSync(audPath, norm.audio); temAud = true; }
      } catch {}
      const shaWebp = crypto.createHash('sha256').update(fs.readFileSync(webpPath)).digest('base64');
      mapa[cod] = { webp: webpPath, audio: temAud ? audPath : null, sha: shaWebp, len: fs.statSync(webpPath).size };
      salvarMapaFigs(mapa);
      await responder('✅ *Animação widescreen' + (temAud ? ' com som' : '') + ' salva para [' + cod + '] ' + hab.nome + '!*\n📌 _Salve a figurinha abaixo nos favoritos para atacar respondendo jogadores:_');
      await enviarFigDoGolpe(sock, from, cod, msg);
      return true;
    } finally {
      try { if (fs.existsSync(inVid)) fs.unlinkSync(inVid); } catch {}
    }
  }

  return false;
}

module.exports = { comandoGolpesVisuais, enviarFigDoGolpe, detectarGolpePorFigurinha };
