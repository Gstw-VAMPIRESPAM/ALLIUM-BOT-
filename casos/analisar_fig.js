const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

async function comandoAnalisarFig({ sock, from, msg, comando, responder, reagir }) {
  if (!['analisarfig', 'figinfo', 'infosticker', 'stickerinfo'].includes(comando)) return false;

  const rawQ = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const quoted = rawQ?.ephemeralMessage?.message || rawQ?.viewOnceMessage?.message || rawQ?.viewOnceMessageV2?.message || rawQ;
  const stickerMsg = quoted?.stickerMessage || msg?.message?.stickerMessage;

  if (!stickerMsg) {
    return responder('🔍 *Responda a uma figurinha* com *' + '*analisarfig* para medir o FPS, nitidez, peso e nota de fluidez!');
  }

  await reagir('🔬');
  const tmpFile = path.join('./dados', 'probe_' + Date.now() + '.webp');

  try {
    const targetMsg = quoted ? { key: msg.key, message: quoted } : msg;
    const buf = await downloadMediaMessage(targetMsg, 'buffer', {});
    fs.writeFileSync(tmpFile, buf);

    const tamanhoBytes = buf.length;
    const tamanhoKB = (tamanhoBytes / 1024).toFixed(1);
    const animada = !!stickerMsg.isAnimated;

    let largura = stickerMsg.width || 512;
    let altura = stickerMsg.height || 512;
    let frames = animada ? 0 : 1;
    let duracaoSeg = 0;
    let fpsReal = 0;

    try {
      const out = execFileSync('ffprobe', [
        '-v', 'error',
        '-select_streams', 'v:0',
        '-count_frames',
        '-show_entries', 'stream=width,height,nb_read_frames,r_frame_rate,duration:format=duration',
        '-of', 'json',
        tmpFile
      ], { encoding: 'utf8', timeout: 10000 });

      const info = JSON.parse(out || '{}');
      const st = info.streams?.[0] || {};
      if (st.width) largura = st.width;
      if (st.height) altura = st.height;
      if (st.nb_read_frames) frames = Number(st.nb_read_frames);

      const durRaw = Number(st.duration || info.format?.duration || 0);
      if (durRaw > 0) duracaoSeg = durRaw;

      if (duracaoSeg > 0 && frames > 1) {
        fpsReal = frames / duracaoSeg;
      } else if (st.r_frame_rate && st.r_frame_rate.includes('/')) {
        const [num, den] = st.r_frame_rate.split('/').map(Number);
        if (den > 0 && num > 0 && num / den <= 60) fpsReal = num / den;
      }
    } catch {}

    // Fallback via contagem de chunks ANMF dentro do WebP caso ffprobe não leia duração
    if (animada && frames <= 1) {
      const matches = buf.toString('binary').match(/ANMF/g);
      if (matches) frames = matches.length;
    }

    const kbpsVideo = duracaoSeg > 0 ? (tamanhoBytes / 1024 / duracaoSeg).toFixed(1) : tamanhoKB;

    // Cálculo de Nota de Fluidez & Qualidade (0 a 10)
    let nota = 10.0;
    let seloFluidez = '🟢 Fluidez Máxima (Lisa)';

    if (!animada) {
      seloFluidez = '🖼️ Estática (1 frame)';
      if (largura < 512 || altura < 512) nota -= 1.5;
      if (tamanhoBytes < 15 * 1024) nota -= 1.5;
    } else {
      if (fpsReal > 0 && fpsReal < 8) {
        nota -= 3.5;
        seloFluidez = '🔴 Baixa Fluidez (Travando)';
      } else if (fpsReal >= 8 && fpsReal < 12) {
        nota -= 1.5;
        seloFluidez = '🟡 Fluidez Média';
      } else if (fpsReal >= 12) {
        seloFluidez = '🟢 Alta Fluidez (15 FPS)';
      } else {
        seloFluidez = '🔵 Animada (' + frames + ' quadros)';
      }

      if (largura < 320) nota -= 1.5;
      if (Number(kbpsVideo) < 25) nota -= 1.5;
      if (tamanhoBytes > 1100 * 1024) nota -= 1.0;
    }

    nota = Math.max(1.0, Math.min(10.0, nota)).toFixed(1);

    const relatorio =
      '🔬 *ANÁLISE TÉCNICA DA FIGURINHA*\n\n' +
      '🎞️ *Tipo:* ' + (animada ? 'Animada (WebP)' : 'Estática (WebP)') + '\n' +
      '⚡ *Status:* ' + seloFluidez + '\n' +
      '📐 *Resolução:* ' + largura + 'x' + altura + ' px\n' +
      '📦 *Tamanho:* ' + tamanhoKB + ' KB ' + (tamanhoBytes <= 1100 * 1024 ? '✅' : '⚠️ (>1100 KB)') + '\n' +
      (animada ? ('🎬 *Quadros:* ' + frames + ' frames\n') : '') +
      (duracaoSeg > 0 ? ('⏱️ *Duração:* ' + duracaoSeg.toFixed(2) + 's\n') : '') +
      (fpsReal > 0 ? ('🚀 *FPS Real:* ' + fpsReal.toFixed(1) + ' FPS\n') : '') +
      '💎 *Densidade/Nitidez:* ' + kbpsVideo + (duracaoSeg > 0 ? ' KB/s' : ' KB total') + '\n\n' +
      '🏆 *Nota Geral:* *' + nota + ' / 10*';

    return responder(relatorio);
  } catch (e) {
    return responder('❌ Não consegui analisar essa figurinha: ' + e.message);
  } finally {
    try { if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile); } catch {}
  }
}

module.exports = { comandoAnalisarFig };
