const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const fs = require('fs');
const { exec } = require('child_process');
const config = require('../config');
const { createStaticSticker, createAnimatedSticker, normalizeStickerAudio } = require('../motor-js/convert.js');
const { sendSoundSticker, installSoundStickerEncoder, installSoundStickerDecoder } = require('../motor-js/sound-sticker.js');

installSoundStickerEncoder();
installSoundStickerDecoder();

async function baixarComRetry(mediaMsg, tentativas = 3) {
  let ultErro;
  for (let i = 0; i < tentativas; i++) {
    try {
      return await downloadMediaMessage(mediaMsg, 'buffer', {});
    } catch (e) {
      ultErro = e;
      await new Promise(r => setTimeout(r, 1200));
    }
  }
  throw ultErro;
}

const bancoAudios = {};

async function comandosFigurinhas(sock, msg, comando, args, texto, from, remetente, responder, reagir) {
  const gatilhosFig = ['s', 'f', 'fig', 'sticker', 'figurinha'];
  const gatilhosSom = ['som', 'fs', 'figsom'];
  const gatilhosEa = ['extrairaudio', 'ea', 'extrair'];

  const rawQ = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const quoted = rawQ?.ephemeralMessage?.message || rawQ?.viewOnceMessage?.message || rawQ?.viewOnceMessageV2?.message || rawQ;
  const isImagem = msg.message?.imageMessage || quoted?.imageMessage;
  const isVideo = msg.message?.videoMessage || quoted?.videoMessage;
  const isAudio = msg.message?.audioMessage || quoted?.audioMessage;
  const isSticker = msg.message?.stickerMessage || quoted?.stickerMessage;

  if (gatilhosFig.includes(comando) || gatilhosSom.includes(comando)) {
    if (!isImagem && !isVideo) {
      await reagir('❌');
      return responder('🧄 Envie ou responda a uma *foto/vídeo/GIF* com *' + config.prefixo + comando + '* (use *inteiro* para não cortar).');
    }
    await reagir('🧄');
    const fit = texto.toLowerCase().includes('inteiro') ? 'inteiro' : 'cortar';
    const sound = gatilhosSom.includes(comando);
    const mediaMsg = (quoted?.imageMessage || quoted?.videoMessage) ? { message: quoted } : msg;
    const buffer = await baixarComRetry(mediaMsg, 3);
    const solicitante = (msg.pushName || "Vampiro").trim();
    const meta = { pack: "👤 " + solicitante + " | " + config.nomeBot, author: "🦇 " + config.nomeBot, emojis: ["🧄", "🦇"] };

    try {
      if (isVideo) {
        const res = await createAnimatedSticker(buffer, { fit, withAudio: !!sound, maxSeconds: 15, meta });
        if (sound) {
          let audioBuf = res.audio;
          if (!audioBuf) {
            const norm = await normalizeStickerAudio(buffer);
            audioBuf = norm.audio;
          }
          await sendSoundSticker(sock, from, { sticker: res.sticker, audio: audioBuf, quoted: msg });
        } else {
          await sock.sendMessage(from, { sticker: res.sticker }, { quoted: msg });
        }
      } else {
        const res = await createStaticSticker(buffer, { fit, meta });
        await sock.sendMessage(from, { sticker: res.sticker }, { quoted: msg });
      }
    } catch (e) {
      await reagir('❌');
      await responder('❌ ' + (e.message || 'Erro ao criar figurinha com som.'));
    }
    return true;
  }

  if (gatilhosEa.includes(comando)) {
    if (!isVideo && !isSticker) return responder('🎵 Responda a um *vídeo* com *' + config.prefixo + 'ea*.');
    await reagir('🧄');
    const mediaMsg = (quoted?.videoMessage || quoted?.stickerMessage) ? { message: quoted } : msg;
    const buffer = await downloadMediaMessage(mediaMsg, 'buffer', {});
    const idTemp = Date.now();
    const entrada = './dados/vid_' + idTemp + '.mp4';
    const saida = './dados/aud_' + idTemp + '.ogg';

    fs.writeFileSync(entrada, buffer);
    exec('ffmpeg -y -i ' + entrada + ' -vn -c:a libopus -b:a 64k -ar 48000 ' + saida, async (err) => {
      if (fs.existsSync(entrada)) fs.unlinkSync(entrada);
      if (err || !fs.existsSync(saida)) return responder('❌ Essa mídia não tem áudio.');
      await sock.sendMessage(from, { audio: fs.readFileSync(saida), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg });
      if (fs.existsSync(saida)) fs.unlinkSync(saida);
    });
    return true;
  }

  if (comando === 'audio') {
    if (args[0] === 'limpar') {
      delete bancoAudios[remetente];
      await reagir('🧄');
      return responder('🗑️ Áudio guardado apagado!');
    }
    if (isAudio || isVideo) {
      await reagir('🧄');
      const mediaMsg = (quoted?.audioMessage || quoted?.videoMessage) ? { message: quoted } : msg;
      const buffer = await downloadMediaMessage(mediaMsg, 'buffer', {});
      try {
        const { audio } = await normalizeStickerAudio(buffer);
        bancoAudios[remetente] = { audio, expira: Date.now() + 600000 };
        await responder('🎵 *Áudio guardado por 10 minutos (até 15s)!*\nAgora responda a qualquer figurinha com *' + config.prefixo + 'audio*.');
      } catch (e) {
        await responder('❌ Erro ao preparar áudio: ' + e.message);
      }
      return true;
    }
    if (isSticker) {
      const salvo = bancoAudios[remetente];
      if (!salvo || Date.now() > salvo.expira) {
        return responder('❌ Nenhum áudio guardado! Responda a um áudio/vídeo com *' + config.prefixo + 'audio* primeiro.');
      }
      await reagir('🧄');
      const mediaMsg = quoted?.stickerMessage ? { message: quoted } : msg;
      const webpBuf = await downloadMediaMessage(mediaMsg, 'buffer', {});
      await sendSoundSticker(sock, from, { sticker: webpBuf, audio: salvo.audio, quoted: msg });
      return true;
    }
    return responder('🎵 *Como usar:*\n1º Responda um áudio/vídeo com *' + config.prefixo + 'audio*\n2º Responda uma figurinha com *' + config.prefixo + 'audio*');
  }

  return false;
}

module.exports = { comandosFigurinhas };
