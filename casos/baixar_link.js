const { execFile, exec } = require('child_process');
const fs = require('fs');
const config = require('../config');
const { lerConfig } = require('./sistema');

function rodarYtDlp(args) {
  return new Promise((resolve, reject) => {
    execFile('yt-dlp', args, { timeout: 90000 }, (err) => {
      if (err) return reject(err);
      resolve(true);
    });
  });
}

function compactarSeGrande(entrada, saida) {
  return new Promise((resolve) => {
    const tamMB = fs.statSync(entrada).size / (1024 * 1024);
    if (tamMB <= 15) return resolve(entrada);
    exec('ffmpeg -y -i ' + entrada + ' -vcodec libx264 -crf 28 -preset ultrafast -acodec aac -b:a 96k ' + saida, (err) => {
      if (!err && fs.existsSync(saida)) {
        fs.unlinkSync(entrada);
        return resolve(saida);
      }
      resolve(entrada);
    });
  });
}

async function comandosBaixarLink(sock, msg, comando, texto, from, remetente, responder, reagir) {
  if (!['baixar', 'video', 'dl', 'mp3', 'baixaraudio'].includes(comando)) return false;

  const p = config.prefixo;
  const link = (texto || '').trim().split(/\s+/).find(s => s.startsWith('http'));
  if (!link) {
    await reagir('❌');
    return responder('🔗 Cole o link junto com o comando!\nEx: *' + p + 'baixar https://...* ou *' + p + 'mp3 https://...*');
  }

  await reagir('⏳');
  const cfg = lerConfig();
  const destino = cfg.pv?.[remetente] ? remetente : from;
  const id = Date.now();

  try {
    if (comando === 'mp3' || comando === 'baixaraudio') {
      const arqAudio = './dados/linkaud_' + id + '.m4a';
      await rodarYtDlp(['-f', 'bestaudio[ext=m4a]/bestaudio', '--max-filesize', '20M', '-o', arqAudio, link]);
      if (!fs.existsSync(arqAudio)) throw new Error('Falha no áudio');

      await sock.sendMessage(destino, { audio: fs.readFileSync(arqAudio), mimetype: 'audio/mp4', ptt: false }, { quoted: msg });
      fs.unlinkSync(arqAudio);
      await reagir('✅');
      if (destino !== from) await responder('📩 Áudio enviado no seu *privado*!');
      return true;
    }

    const bruto = './dados/linkvid_' + id + '.mp4';
    const leve = './dados/linkvid_ok_' + id + '.mp4';
    await rodarYtDlp(['-f', 'best[height<=720][ext=mp4]/best[ext=mp4]/best', '--merge-output-format', 'mp4', '--max-filesize', '35M', '-o', bruto, link]);
    if (!fs.existsSync(bruto)) throw new Error('Falha no vídeo');

    const finalVid = await compactarSeGrande(bruto, leve);
    await sock.sendMessage(destino, { video: fs.readFileSync(finalVid), caption: '🎬 *Vídeo baixado pelo ' + config.nomeBot + '*' }, { quoted: msg });
    if (fs.existsSync(finalVid)) fs.unlinkSync(finalVid);
    await reagir('✅');
    if (destino !== from) await responder('📩 Vídeo enviado no seu *privado*!');
    return true;
  } catch {
    await reagir('❌');
    return responder('❌ Não consegui baixar esse link. Verifique se o vídeo é público ou tente outro link!');
  }
}

module.exports = { comandosBaixarLink };
