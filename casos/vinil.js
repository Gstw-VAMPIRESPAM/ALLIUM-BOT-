const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const fs = require('fs');
const { exec } = require('child_process');
const config = require('../config');

const bancoCapas = {};

function gerarVinilComMiolo(caminhoRaw, capaRgbaBuf, tamanho = 196) {
  const buf = Buffer.alloc(tamanho * tamanho * 4);
  const centro = tamanho / 2;
  const rMax = centro - 1.5;
  const rRotulo = centro * 0.40;
  const rAnel = centro * 0.11;
  const rFuro = centro * 0.065;

  for (let y = 0; y < tamanho; y++) {
    for (let x = 0; x < tamanho; x++) {
      const dx = x - centro;
      const dy = y - centro;
      const dist = Math.hypot(dx, dy);
      const angulo = Math.atan2(dy, dx);
      const idx = (y * tamanho + x) * 4;

      let r = 14, g = 14, b = 16, a = 0;

      if (dist <= rMax) {
        a = dist > rMax - 1.5 ? Math.round(((rMax - dist) / 1.5) * 255) : 255;

        if (dist <= rFuro) {
          r = 10; g = 10; b = 12;
        } else if (dist <= rAnel) {
          r = 32; g = 32; b = 36;
        } else if (dist <= rRotulo && capaRgbaBuf) {
          const bordaMiolo = dist > rRotulo - 1.5;
          if (bordaMiolo) {
            r = 25; g = 25; b = 28;
          } else {
            r = capaRgbaBuf[idx] || 20;
            g = capaRgbaBuf[idx + 1] || 20;
            b = capaRgbaBuf[idx + 2] || 20;
          }
        } else {
          const anel1 = Math.abs(dist - rMax * 0.56) < 0.9 ? 14 : 0;
          const anel2 = Math.abs(dist - rMax * 0.74) < 0.9 ? 16 : 0;
          const anel3 = Math.abs(dist - rMax * 0.90) < 0.9 ? 14 : 0;
          const microSulco = Math.sin(dist * 2.1) * 3.5;
          const reflexoSuave = Math.pow(Math.abs(Math.cos(angulo - 0.85)), 14) * 26;
          const val = 15 + anel1 + anel2 + anel3 + microSulco + reflexoSuave;
          r = Math.max(8, Math.min(255, val));
          g = Math.max(8, Math.min(255, val));
          b = Math.max(9, Math.min(255, val + 2));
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
  if (comando !== 'vinil' && comando !== 'capa' && comando !== 'capaaudio') return false;

  const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const isAudio = msg.message?.audioMessage || quoted?.audioMessage || msg.message?.documentMessage || quoted?.documentMessage;
  const isImg = msg.message?.imageMessage || quoted?.imageMessage;

  if (comando === 'capa' || comando === 'capaaudio') {
    const remetente = msg.key.participant || msg.key.remoteJid || from;

    if (isImg) {
      await reagir('🖼️');
      try {
        const imgMsg = msg.message?.imageMessage ? msg : { key: msg.key, message: quoted };
        const imgBuf = await downloadMediaMessage(imgMsg, 'buffer', {});
        bancoCapas[remetente] = { img: imgBuf, expira: Date.now() + 10 * 60 * 1000 };
        return responder('🖼️ *Imagem salva por 10 minutos!*\nAgora responda a qualquer *áudio* ou *música* com *' + config.prefixo + 'capa*.');
      } catch {
        return responder('❌ Não consegui baixar essa imagem.');
      }
    }

    if (isAudio) {
      const salva = bancoCapas[remetente];
      if (!salva || Date.now() > salva.expira) {
        return responder('⚠️ Nenhuma imagem guardada! Primeiro envie ou responda a uma *foto* com *' + config.prefixo + 'capa*.');
      }
      await reagir('🎵');
      const id = Date.now();
      const inAud = './dados/cap_aud_' + id;
      const inImg = './dados/cap_img_' + id + '.jpg';
      const outMp3 = './dados/cap_out_' + id + '.mp3';

      try {
        const audMsg = (quoted?.audioMessage || quoted?.documentMessage) ? { key: msg.key, message: quoted } : msg;
        fs.writeFileSync(inAud, await downloadMediaMessage(audMsg, 'buffer', {}));
        fs.writeFileSync(inImg, salva.img);

        exec(
          'ffmpeg -y -i ' + inAud + ' -i ' + inImg + ' -map 0:a -map 1:v -c:a libmp3lame -b:a 128k -c:v mjpeg -id3v2_version 3 -metadata:s:v title="Album cover" -metadata:s:v comment="Cover (front)" ' + outMp3,
          async (err) => {
            [inAud, inImg].forEach(f => { if (fs.existsSync(f)) fs.unlinkSync(f); });
            if (err || !fs.existsSync(outMp3)) {
              await reagir('❌');
              return responder('❌ Não consegui colocar a capa nesse áudio.');
            }
            await sock.sendMessage(from, {
              audio: fs.readFileSync(outMp3),
              mimetype: 'audio/mpeg',
              fileName: 'musica_com_capa.mp3'
            }, { quoted: msg });
            fs.unlinkSync(outMp3);
          }
        );
        return true;
      } catch {
        return responder('❌ Erro ao baixar o áudio.');
      }
    }

    return responder('🖼️ *Como usar:*\n1️⃣ Envie ou responda a uma *foto* com *' + config.prefixo + 'capa*\n2️⃣ Responda a um *áudio/música* com *' + config.prefixo + 'capa*');
  }

  if (!isAudio) {
    await reagir('❌');
    return responder('💿 Responda a um *áudio* ou *música* com *' + config.prefixo + 'vinil*!');
  }

  await reagir('💿');
  const mediaMsg = (quoted?.audioMessage || quoted?.documentMessage) ? { key: msg.key, message: quoted } : msg;
  const buffer = await downloadMediaMessage(mediaMsg, 'buffer', {});
  const idTemp = Date.now();
  const entradaAudio = './dados/vin_aud_' + idTemp;
  const capaExtraida = './dados/vin_cap_' + idTemp + '.jpg';
  const capaQuad = './dados/vin_sq_' + idTemp + '.png';
  const mioloRaw = './dados/vin_mio_' + idTemp + '.rgba';
  const fundoBlur = './dados/vin_bg_' + idTemp + '.jpg';
  const rawTemp = './dados/vin_raw_' + idTemp + '.rgba';
  const discoPng = './dados/vin_png_' + idTemp + '.png';
  const saidaVideo = './dados/vin_vid_' + idTemp + '.mp4';

  fs.writeFileSync(entradaAudio, buffer);

  exec('ffmpeg -y -i ' + entradaAudio + ' -map 0:v:0 -vframes 1 ' + capaExtraida, () => {
    const temCapa = fs.existsSync(capaExtraida) && fs.statSync(capaExtraida).size > 500;

    if (temCapa) {
      exec('ffmpeg -y -i ' + capaExtraida + ' -vf "scale=196:196:force_original_aspect_ratio=increase,crop=196:196" -f rawvideo -pix_fmt rgba ' + mioloRaw, () => {
        const mioloBuf = fs.existsSync(mioloRaw) ? fs.readFileSync(mioloRaw) : null;
        gerarVinilComMiolo(rawTemp, mioloBuf, 196);

        const cmd =
          'ffmpeg -y -f rawvideo -pix_fmt rgba -s 196x196 -i ' + rawTemp + ' ' + discoPng + ' && ' +
          'ffmpeg -y -i ' + capaExtraida + ' -vf "scale=196:196:force_original_aspect_ratio=increase,crop=196:196" ' + capaQuad + ' && ' +
          'ffmpeg -y -i ' + capaExtraida + ' -vf "scale=360:360:force_original_aspect_ratio=increase,crop=360:360,boxblur=10:2,eq=brightness=-0.08:saturation=1.2" ' + fundoBlur + ' && ' +
          'ffmpeg -y -loop 1 -framerate 15 -i ' + fundoBlur + ' -loop 1 -framerate 15 -i ' + discoPng + ' -loop 1 -framerate 15 -i ' + capaQuad + ' -i ' + entradaAudio +
          ' -filter_complex "[1:v]rotate=t*2.0:c=none:ow=196:oh=196[disc];[0:v][disc]overlay=134:82[bg];[bg][2:v]overlay=28:82[v]"' +
          ' -map "[v]" -map 3:a -c:v libx264 -preset ultrafast -crf 27 -pix_fmt yuv420p -c:a aac -b:a 96k -shortest -t 60 ' + saidaVideo;

        exec(cmd, async (err) => {
          [entradaAudio, capaExtraida, capaQuad, mioloRaw, fundoBlur, rawTemp, discoPng].forEach(f => { if (fs.existsSync(f)) fs.unlinkSync(f); });
          if (err || !fs.existsSync(saidaVideo)) {
            await reagir('❌');
            return responder('❌ Erro ao gerar o disco de vinil.');
          }
          await sock.sendMessage(from, { video: fs.readFileSync(saidaVideo), ptv: true }, { quoted: msg });
          fs.unlinkSync(saidaVideo);
        });
      });
    } else {
      gerarVinilComMiolo(rawTemp, null, 250);
      const cmd =
        'ffmpeg -y -f rawvideo -pix_fmt rgba -s 250x250 -i ' + rawTemp + ' ' + discoPng + ' && ' +
        'ffmpeg -y -loop 1 -framerate 15 -i ' + discoPng + ' -i ' + entradaAudio +
        ' -vf "rotate=t*2.0:c=#121216:ow=360:oh=360"' +
        ' -map 0:v -map 1:a -c:v libx264 -preset ultrafast -crf 27 -pix_fmt yuv420p -c:a aac -b:a 96k -shortest -t 60 ' + saidaVideo;

      exec(cmd, async (err) => {
        [entradaAudio, capaExtraida, rawTemp, discoPng].forEach(f => { if (fs.existsSync(f)) fs.unlinkSync(f); });
        if (err || !fs.existsSync(saidaVideo)) {
          await reagir('❌');
          return responder('❌ Erro ao gerar o disco de vinil.');
        }
        await sock.sendMessage(from, { video: fs.readFileSync(saidaVideo), ptv: true }, { quoted: msg });
        fs.unlinkSync(saidaVideo);
      });
    }
  });

  return true;
}

module.exports = { comandoVinil };
