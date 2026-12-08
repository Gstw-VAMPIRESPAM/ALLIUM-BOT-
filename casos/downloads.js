const { execFile, exec } = require('child_process');
const fs = require('fs');
const config = require('../config');
const { lerConfig } = require('./sistema');

function baixarComYtDlp(url, destinoBruto) {
  return new Promise((resolve, reject) => {
    const args = [
      '-f', 'bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/best[height<=720][ext=mp4]/best[ext=mp4]/best',
      '--merge-output-format', 'mp4',
      '--concurrent-fragments', '4',
      '--no-warnings',
      '--no-check-certificates',
      '--geo-bypass',
      '--max-filesize', '80M',
      '--user-agent', 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
      '-o', destinoBruto,
      url
    ];
    execFile('yt-dlp', args, { timeout: 120000 }, (err) => {
      if (err || !fs.existsSync(destinoBruto)) return reject(err || new Error('Falha no download'));
      resolve(true);
    });
  });
}

function compactarMp4(entrada, saida) {
  try { const st = fs.statSync(entrada); if (st.size <= 24 * 1024 * 1024) return Promise.resolve(false); } catch {}
  return new Promise((resolve) => {
    const cmd = 'ffmpeg -y -i ' + entrada + ' -c:v libx264 -preset ultrafast -crf 26 -vf "scale=\'min(1080,iw)\':-2" -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 128k ' + saida;
    exec(cmd, { timeout: 90000 }, (err) => {
      resolve(!err && fs.existsSync(saida));
    });
  });
}

async function comandosDownloads(sock, msg, comando, args, texto, from, remetente, responder, reagir) {
  const gatilhos = ['tiktok', 'tt', 'insta', 'ig', 'reels', 'yt', 'youtube', 'shorts', 'video', 'dl', 'baixar'];
  if (!gatilhos.includes(comando)) return false;

  const p = config.prefixo;
  const link = args[0] || '';
  if (!link || !link.startsWith('http')) {
    await reagir('❌');
    return responder('📥 Envie o link do vídeo! Ex: *' + p + comando + ' <link>*');
  }

  await reagir('📥');
  const cfg = lerConfig();
  const destino = cfg.pv?.[remetente] ? remetente : from;
  const id = Date.now();
  const brutoMp4 = './dados/dl_raw_' + id + '.mp4';
  const finalMp4 = './dados/dl_hd_' + id + '.mp4';

  try {
    await baixarComYtDlp(link.trim(), brutoMp4);
    const compactou = await compactarMp4(brutoMp4, finalMp4);
    const arquivoEnvio = compactou ? finalMp4 : brutoMp4;

    await sock.sendMessage(destino, {
      video: fs.readFileSync(arquivoEnvio),
      caption: '📥 *Download HD Compactado via ' + config.nomeBot + ' 🧄*'
    }, { quoted: msg });

    if (fs.existsSync(brutoMp4)) fs.unlinkSync(brutoMp4);
    if (fs.existsSync(finalMp4)) fs.unlinkSync(finalMp4);

    if (destino !== from) {
      await responder('📩 Vídeo HD enviado no seu *privado*!');
    }
  } catch {
    if (fs.existsSync(brutoMp4)) fs.unlinkSync(brutoMp4);
    if (fs.existsSync(finalMp4)) fs.unlinkSync(finalMp4);
    await reagir('❌');
    await responder('❌ Não consegui baixar esse link (verifique se a conta é pública ou se o link está correto).');
  }

  return true;
}

module.exports = { comandosDownloads };
