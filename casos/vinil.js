const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const fs = require('fs');
const { exec } = require('child_process');
const config = require('../config');

function gerarVinilRaw(caminhoRaw, tamanho = 240) {
  const buf = Buffer.alloc(tamanho * tamanho * 4);
  const centro = tamanho / 2;
  const raio = centro - 4;

  for (let y = 0; y < tamanho; y++) {
    for (let x = 0; x < tamanho; x++) {
      const dx = x - centro;
      const dy = y - centro;
      const dist = Math.hypot(dx, dy);
      const angulo = Math.atan2(dy, dx);
      const idx = (y * tamanho + x) * 4;

      let r = 13, g = 13, b = 13, a = 0;

      if (dist <= raio) {
        a = 255;
        if (dist <= 12) {
          r = 13; g = 13; b = 13;
        } else if (dist <= 16) {
          r = 140; g = 140; b = 140;
        } else if (dist <= 44) {
          r = (dist > 36 && dist < 39) ? 90 : 170;
          g = 15;
          b = (dist > 36 && dist < 39) ? 25 : 40;
        } else {
          const sulco = Math.sin(dist * 1.2) > 0.3 ? 12 : 0;
          const brilho = Math.pow(Math.abs(Math.cos(angulo - 0.78)), 8) * 65;
          r = Math.min(255, 24 + sulco + brilho);
          g = Math.min(255, 24 + sulco + brilho);
          b = Math.min(255, 28 + sulco + brilho);
        }
      }

      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = a;
    }
  }
  fs.writeFileSync(caminhoRaw, buf);
}

async function comandoVinil(sock, msg, comando, from, responder, reagir) {
  if (comando !== 'vinil') return false;

  const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const isAudio = msg.message?.audioMessage || quoted?.audioMessage;
  const isVideo = msg.message?.videoMessage || quoted?.videoMessage;
  const isImg = quoted?.imageMessage;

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
  const capaQuad = './dados/vin_sq_' + idTemp + '.png';
  const rawTemp = './dados/vin_raw_' + idTemp + '.rgba';
  const discoPng = './dados/vin_png_' + idTemp + '.png';
  const saidaVideo = './dados/vin_vid_' + idTemp + '.mp4';

  fs.writeFileSync(entradaAudio, buffer);

  exec('ffmpeg -y -i ' + entradaAudio + ' -an -vframes 1 ' + capaExtraida, async () => {
    let temCapa = fs.existsSync(capaExtraida) && fs.statSync(capaExtraida).size > 500;

    // Fallback: usa foto de perfil do remetente se o áudio não tiver capa embutida
    if (!temCapa) {
      try {
        const remetente = msg.key.participant || msg.key.remoteJid;
        const ppUrl = await sock.profilePictureUrl(remetente, 'image');
        if (ppUrl) {
          const r = await fetch(ppUrl);
          if (r.ok) {
            fs.writeFileSync(capaExtraida, Buffer.from(await r.arrayBuffer()));
            temCapa = true;
          }
        }
      } catch {}
    }

    gerarVinilRaw(rawTemp, 240);

    let cmd = '';
    if (temCapa) {
      // Monta capa quadrada à esquerda + disco preto girando saindo pela lateral direita (sem fundo borrado)
      cmd =
        'ffmpeg -y -f rawvideo -pix_fmt rgba -s 240x240 -i ' + rawTemp + ' ' + discoPng + ' && ' +
        'ffmpeg -y -i ' + capaExtraida + ' -vf "scale=240:240:force_original_aspect_ratio=increase,crop=240:240" ' + capaQuad + ' && ' +
        'ffmpeg -y -f lavfi -i color=c=0x0d0d0d:s=420x280:r=15 -loop 1 -framerate 15 -i ' + discoPng + ' -loop 1 -framerate 15 -i ' + capaQuad + ' -i ' + entradaAudio +
        ' -filter_complex "[1:v]rotate=t*2.0:c=none:ow=240:oh=240[disc];[0:v][disc]overlay=155:20[bg];[bg][2:v]overlay=25:20[v]"' +
        ' -map "[v]" -map 3:a -c:v libx264 -preset ultrafast -crf 28 -pix_fmt yuv420p -c:a aac -b:a 96k -shortest -t 60 ' + saidaVideo;
    } else {
      cmd =
        'ffmpeg -y -f rawvideo -pix_fmt rgba -s 240x240 -i ' + rawTemp + ' ' + discoPng + ' && ' +
        'ffmpeg -y -loop 1 -framerate 15 -i ' + discoPng + ' -i ' + entradaAudio +
        ' -vf "rotate=t*2.0:c=#0d0d0d:ow=280:oh=280"' +
        ' -map 0:v -map 1:a -c:v libx264 -preset ultrafast -crf 28 -pix_fmt yuv420p -c:a aac -b:a 96k -shortest -t 60 ' + saidaVideo;
    }

    exec(cmd, async (err) => {
      [entradaAudio, capaExtraida, capaQuad, rawTemp, discoPng].forEach(f => { if (fs.existsSync(f)) fs.unlinkSync(f); });

      if (err || !fs.existsSync(saidaVideo)) {
        await reagir('❌');
        return responder('❌ Erro ao gerar o disco de vinil.');
      }

      await sock.sendMessage(from, {
        video: fs.readFileSync(saidaVideo),
        caption: '💿 *Vinil*'
      }, { quoted: msg });
      fs.unlinkSync(saidaVideo);
    });
  });

  return true;
}

module.exports = { comandoVinil };
