const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const fs = require('fs');
const { exec } = require('child_process');
const config = require('../config');

const filtrosAudio = {
  bass: 'bass=g=18:f=110:w=0.6,volume=1.2',
  nightcore: 'asetrate=44100*1.28,aresample=44100,atempo=1.02',
  slowed: 'asetrate=44100*0.82,aresample=44100',
  esquilo: 'asetrate=44100*1.55,aresample=44100',
  robo: 'aecho=0.8:0.88:30:0.6,aphaser=in_gain=0.4',
  reverso: 'areverse'
};

async function comandoEditorAudio(sock, msg, comando, from, responder, reagir) {
  if (!filtrosAudio[comando]) return false;

  const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const isAudio = msg.message?.audioMessage || quoted?.audioMessage;
  const isVideo = msg.message?.videoMessage || quoted?.videoMessage;

  if (!isAudio && !isVideo) {
    await reagir('❌');
    return responder('🎛️ Responda a um *áudio* ou *música* com *' + config.prefixo + comando + '*!');
  }

  await reagir('🎛️');
  const mediaMsg = (quoted?.audioMessage || quoted?.videoMessage) ? { message: quoted } : msg;
  const buffer = await downloadMediaMessage(mediaMsg, 'buffer', {});
  const idTemp = Date.now();
  const entrada = './dados/ed_in_' + idTemp;
  const saida = './dados/ed_out_' + idTemp + '.ogg';

  fs.writeFileSync(entrada, buffer);

  const cmd = 'ffmpeg -y -i ' + entrada + ' -vn -af "' + filtrosAudio[comando] + '" -c:a libopus -b:a 64k -ar 48000 ' + saida;
  exec(cmd, async (err) => {
    if (fs.existsSync(entrada)) fs.unlinkSync(entrada);
    if (err || !fs.existsSync(saida)) {
      await reagir('❌');
      return responder('❌ Erro ao aplicar efeito *' + comando + '*.');
    }
    await sock.sendMessage(from, { audio: fs.readFileSync(saida), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg });
    fs.unlinkSync(saida);
  });

  return true;
}

module.exports = { comandoEditorAudio };
