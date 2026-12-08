const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const fs = require('fs');
const { exec } = require('child_process');
const config = require('../config');

function gerarVinilRaw(caminhoRaw, tamanho = 300) {
  const buf = Buffer.alloc(tamanho * tamanho * 4);
  const centro = tamanho / 2;

  for (let y = 0; y < tamanho; y++) {
    for (let x = 0; x < tamanho; x++) {
      const dx = x - centro;
      const dy = y - centro;
      const dist = Math.hypot(dx, dy);
      const angulo = Math.atan2(dy, dx);
      const idx = (y * tamanho + x) * 4;

      let r = 13, g = 13, b = 13;

      if (dist <= 145) {
        if (dist <= 13) {
          r = 10; g = 10; b = 10; // Furo central
        } else if (dist <= 16) {
          r = 110; g = 110; b = 110; // Anel metálico interno
        } else if (dist <= 52) {
          // Rótulo central carmesim com detalhe
          r = (dist > 43 && dist < 46) ? 75 : 155;
          g = 0;
          b = (dist > 43 && dist < 46) ? 18 : 36;
        } else {
          // Disco preto com sulcos circulares e reflexo diagonal realista
          const sulco = Math.sin(dist * 1.1) > 0.3 ? 10 : 0;
          const brilho = Math.pow(Math.abs(Math.cos(angulo - 0.78)), 10) * 55;
          r = Math.min(255, 22 + sulco + brilho);
          g = Math.min(255, 22 + sulco + brilho);
          b = Math.min(255, 24 + sulco + brilho);
        }
      }

      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = 255;
    }
  }
  fs.writeFileSync(caminhoRaw, buf);
}

async function comandoVinil(sock, msg, comando, from, responder, reagir) {
  if (comando !== 'vinil') return false;

  const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const isAudio = msg.message?.audioMessage || quoted?.audioMessage;
  const isVideo = msg.message?.videoMessage || quoted?.videoMessage;

  if (!isAudio && !isVideo) {
    await reagir('❌');
    return responder('💿 Responda a um *áudio* ou *música* com *' + config.prefixo + 'vinil*!');
  }

  await reagir('💿');
  const mediaMsg = (quoted?.audioMessage || quoted?.videoMessage) ? { message: quoted } : msg;
  const buffer = await downloadMediaMessage(mediaMsg, 'buffer', {});
  const idTemp = Date.now();
  const entradaAudio = './dados/vin_aud_' + idTemp;
  const capaExtraida = './dados/vin_cap_' + idTemp + '.jpg';
  const rawTemp = './dados/vin_raw_' + idTemp + '.rgba';
  const discoPng = './dados/vin_png_' + idTemp + '.png';
  const saidaVideo = './dados/vin_vid_' + idTemp + '.mp4';

  fs.writeFileSync(entradaAudio, buffer);

  exec('ffmpeg -y -i ' + entradaAudio + ' -an -vframes 1 ' + capaExtraida, () => {
    const temCapa = fs.existsSync(capaExtraida) && fs.statSync(capaExtraida).size > 500;

    let cmdPrep = '';
    if (temCapa) {
      cmdPrep = 'ffmpeg -y -i ' + capaExtraida + ' -vf "scale=300:300:force_original_aspect_ratio=increase,crop=300:300" ' + discoPng + ' && ';
    } else {
      gerarVinilRaw(rawTemp, 300);
      cmdPrep = 'ffmpeg -y -f rawvideo -pix_fmt rgba -s 300x300 -i ' + rawTemp + ' ' + discoPng + ' && ';
    }

    const cmd = cmdPrep +
      'ffmpeg -y -loop 1 -framerate 15 -i ' + discoPng + ' -i ' + entradaAudio +
      ' -vf "rotate=t*1.8:c=#0d0d0d:ow=300:oh=300"' +
      ' -map 0:v -map 1:a -c:v libx264 -preset ultrafast -crf 30 -pix_fmt yuv420p -c:a aac -b:a 96k -shortest -t 60 ' + saidaVideo;

    exec(cmd, async (err) => {
      [entradaAudio, capaExtraida, rawTemp, discoPng].forEach(f => { if (fs.existsSync(f)) fs.unlinkSync(f); });

      if (err || !fs.existsSync(saidaVideo)) {
        await reagir('❌');
        return responder('❌ Erro ao gerar o disco de vinil.');
      }

      await sock.sendMessage(from, {
        video: fs.readFileSync(saidaVideo),
        ptv: true
      }, { quoted: msg });
      fs.unlinkSync(saidaVideo);
    });
  });

  return true;
}

module.exports = { comandoVinil };
