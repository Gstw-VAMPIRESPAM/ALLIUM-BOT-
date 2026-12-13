const fs = require('fs');
const path = require('path');
const { execFileSync, execFile } = require('child_process');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

async function baixarMidiaSafe(targetMsg, tentativas = 3) {
  let ult;
  for (let i = 0; i < tentativas; i++) {
    try { return await downloadMediaMessage(targetMsg, 'buffer', {}); }
    catch (e) { ult = e; await new Promise(r => setTimeout(r, 1000)); }
  }
  throw ult;
}

async function comandoCatboxCompactar({ sock, from, msg, comando, responder, reagir }) {
  const cmdsCatbox = ['catbox', 'up', 'upload', 'hospedar'];
  const cmdsComp = ['compactar', 'comprimir', 'reduzir'];
  if (!cmdsCatbox.includes(comando) && !cmdsComp.includes(comando)) return false;

  const quoted = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const alvo = quoted || msg?.message || {};
  const targetMsg = quoted ? { key: msg.key, message: quoted } : msg;

  // ==========================================================
  // 1. *catbox — Sobe qualquer mídia/arquivo e devolve o link
  // ==========================================================
  if (cmdsCatbox.includes(comando)) {
    const temMidia = alvo.imageMessage || alvo.videoMessage || alvo.audioMessage || alvo.stickerMessage || alvo.documentMessage;
    if (!temMidia) {
      return responder('☁️ *Envie ou responda a qualquer foto, vídeo, áudio, figurinha ou arquivo* com *' + '*catbox* para gerar um link direto!');
    }

    await reagir('☁️');
    let ext = 'bin';
    if (alvo.imageMessage) ext = 'jpg';
    else if (alvo.videoMessage) ext = 'mp4';
    else if (alvo.audioMessage) ext = 'ogg';
    else if (alvo.stickerMessage) ext = 'webp';
    else if (alvo.documentMessage?.fileName) {
      const m = alvo.documentMessage.fileName.match(/\.([a-zA-Z0-9]+)$/);
      if (m) ext = m[1];
    }

    const tmpPath = path.join('./dados', 'cb_' + Date.now() + '.' + ext);
    try {
      const buf = await baixarMidiaSafe(targetMsg, 3);
      fs.writeFileSync(tmpPath, buf);

      const proto = 'https:/' + '/';
      const apiCatbox = proto + 'catbox' + '.moe/user/api.php';
      const link = execFileSync('curl', [
        '-4', '-s', '-L', '-k', '--max-time', '60',
        '-F', 'reqtype=fileupload',
        '-F', 'fileToUpload=@' + tmpPath,
        apiCatbox
      ], { encoding: 'utf8' }).trim();

      if (link.startsWith('http')) {
        const mb = (buf.length / (1024 * 1024)).toFixed(2);
        return responder('☁️ *ARQUIVO HOSPEDADO COM SUCESSO!*\n\n📦 *Tamanho:* ' + mb + ' MB\n🔗 *Link direto:* ' + link);
      }
      return responder('❌ O Catbox não retornou um link válido: ' + link);
    } catch (e) {
      return responder('❌ Erro ao enviar arquivo para o Catbox: ' + e.message);
    } finally {
      try { if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath); } catch {}
    }
  }

  // ==========================================================
  // 2. *compactar — Reduz tamanho de vídeos mantendo qualidade
  // ==========================================================
  if (cmdsComp.includes(comando)) {
    if (!alvo.videoMessage) {
      return responder('🎬 *Envie ou responda a um vídeo* com *' + '*compactar* para reduzir o tamanho mantendo a qualidade!');
    }

    await reagir('🗜️');
    const id = Date.now();
    const inVid = path.join('./dados', 'cmp_in_' + id + '.mp4');
    const outVid = path.join('./dados', 'cmp_out_' + id + '.mp4');

    try {
      const buf = await baixarMidiaSafe(targetMsg, 3);
      fs.writeFileSync(inVid, buf);
      const tamAntes = buf.length;

      let durSeg = 15;
      try {
        const pr = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', inVid], { encoding: 'utf8' });
        if (parseFloat(pr) > 0) durSeg = parseFloat(pr);
      } catch {}

      // Calcula bitrate alvo para reduzir ~55% do peso original mantendo alta nitidez
      const kbpsOrig = Math.round((tamAntes * 8) / 1000 / durSeg);
      const kbpsAlvo = Math.max(900, Math.min(4500, Math.round(kbpsOrig * 0.45)));

      await new Promise((resolve, reject) => {
        execFile('ffmpeg', [
          '-y', '-loglevel', 'error',
          '-i', inVid,
          '-map', '0:v:0',
          '-map', '0:a?',
          '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
          '-c:v', 'libx264',
          '-b:v', kbpsAlvo + 'k',
          '-maxrate', Math.round(kbpsAlvo * 1.3) + 'k',
          '-bufsize', Math.round(kbpsAlvo * 2) + 'k',
          '-preset', 'superfast',
          '-threads', '4',
          '-pix_fmt', 'yuv420p',
          '-c:a', 'copy',
          outVid
        ], { timeout: 180000 }, (err, stdout, stderr) => {
          if (err) return reject(new Error((stderr || err.message || '').trim()));
          resolve();
        });
      });

      if (!fs.existsSync(outVid)) throw new Error('Falha na compressão');
      const outBuf = fs.readFileSync(outVid);
      const tamDepois = outBuf.length;
      const mbAntes = (tamAntes / (1024 * 1024)).toFixed(2);
      const mbDepois = (tamDepois / (1024 * 1024)).toFixed(2);
      const econ = Math.max(0, Math.round((1 - tamDepois / tamAntes) * 100));

      await sock.sendMessage(from, {
        video: outBuf,
        caption: '🗜️ *VÍDEO COMPACTADO!*\n\n📉 *Antes:* ' + mbAntes + ' MB\n✅ *Depois:* *' + mbDepois + ' MB* (-' + econ + '%)'
      }, { quoted: msg });
      return true;
    } catch (e) {
      return responder('❌ Não consegui compactar esse vídeo: ' + e.message);
    } finally {
      try { if (fs.existsSync(inVid)) fs.unlinkSync(inVid); } catch {}
      try { if (fs.existsSync(outVid)) fs.unlinkSync(outVid); } catch {}
    }
  }

  return false;
}

module.exports = { comandoCatboxCompactar };
