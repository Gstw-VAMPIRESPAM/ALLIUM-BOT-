const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const config = require('../config');
const { lerConfig, salvarConfig } = require('./sistema');

async function comandoOcultoRd(sock, msg, comando, args, isDono, isSubdono, responder, reagir) {
  if (comando !== 'rd') return false;
  if (!isDono && !isSubdono) return false;

  const cfg = lerConfig();
  if (args[0] === '1') {
    cfg.rdAtivo = true;
    salvarConfig(cfg);
    await reagir('👁️');
    return responder('👁️ *Modo RD ativado!* Mídias de visualização única serão encaminhadas no PV do Criador.');
  } else if (args[0] === '0') {
    cfg.rdAtivo = false;
    salvarConfig(cfg);
    await reagir('🧄');
    return responder('🙈 *Modo RD desativado!*');
  }
  return responder('Use *' + config.prefixo + 'rd 1* ou *' + config.prefixo + 'rd 0*.');
}

async function interceptarVizuUnica(sock, msg, from, nomeUsuario) {
  const cfg = lerConfig();
  if (!cfg.rdAtivo) return;

  const inner = msg.message?.viewOnceMessage?.message || msg.message?.viewOnceMessageV2?.message || msg.message?.viewOnceMessageV2Extension?.message;
  const img = inner?.imageMessage || (msg.message?.imageMessage?.viewOnce ? msg.message.imageMessage : null);
  const vid = inner?.videoMessage || (msg.message?.videoMessage?.viewOnce ? msg.message.videoMessage : null);
  const aud = inner?.audioMessage || (msg.message?.audioMessage?.viewOnce ? msg.message.audioMessage : null);

  if (!img && !vid && !aud) return;

  try {
    const destinoDono = config.lidDono + '@lid';
    const mediaObj = inner ? { message: inner } : msg;
    const buffer = await downloadMediaMessage(mediaObj, 'buffer', {});
    const origem = from.endsWith('@g.us') ? 'Grupo' : 'Privado';
    const info = '👁️ *RD — VISUALIZAÇÃO ÚNICA CAPTURADA*\n👤 *De:* ' + nomeUsuario + '\n📍 *Origem:* ' + origem;

    if (img) {
      await sock.sendMessage(destinoDono, { image: buffer, caption: info + (img.caption ? '\n📝 *Legenda:* ' + img.caption : '') });
    } else if (vid) {
      await sock.sendMessage(destinoDono, { video: buffer, caption: info + (vid.caption ? '\n📝 *Legenda:* ' + vid.caption : '') });
    } else if (aud) {
      await sock.sendMessage(destinoDono, { text: info });
      await sock.sendMessage(destinoDono, { audio: buffer, mimetype: 'audio/ogg; codecs=opus', ptt: true });
    }
  } catch {}
}

module.exports = { comandoOcultoRd, interceptarVizuUnica };
