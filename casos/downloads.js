const { execFile, execFileSync, exec } = require('child_process');
const fs = require('fs');
const config = require('../config');
const { lerConfig } = require('./sistema');

function baixarTikTokDireto(url, destinoBruto) {
  try {
    const proto = 'https:/' + '/';
    const api = proto + 'www.tikwm' + '.com/api/?url=' + encodeURIComponent(url);
    const out = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '12', api], { encoding: 'utf8' });
    const j = JSON.parse(out || '{}');
    const videoUrl = j?.data?.play || j?.data?.wmplay;
    if (videoUrl && videoUrl.startsWith('http')) {
      execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '30', videoUrl, '-o', destinoBruto]);
      return fs.existsSync(destinoBruto) && fs.statSync(destinoBruto).size > 10000;
    }
  } catch {}
  return false;
}

function baixarComYtDlp(url, destinoBruto) {
  return new Promise((resolve, reject) => {
    const args = [
      '--force-ipv4',
      '-f', 'best[ext=mp4]/bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/best',
      '--merge-output-format', 'mp4',
      '--no-warnings',
      '--no-check-certificates',
      '--geo-bypass',
      '--concurrent-fragments', '4',
      '--max-filesize', '80M',
      '--user-agent', 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
      '-o', destinoBruto,
      url
    ];
    execFile('yt-dlp', args, { timeout: 120000 }, (err) => {
      if (err || !fs.existsSync(destinoBruto)) return reject(err || new Error('Falha no yt-dlp'));
      resolve(true);
    });
  });
}

function compactarMp4(entrada, saida) {
  try {
    const st = fs.statSync(entrada);
    if (st.size <= 24 * 1024 * 1024) return Promise.resolve(false);
  } catch {}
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
  const rawMsg = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '';
  const linkMatch = rawMsg.match(/https?:\/\/\S+/i);
  const link = linkMatch ? linkMatch[0].trim() : (args[0] || '').trim();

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
    let baixou = false;

    // 1. Se for TikTok, tenta primeiro API direta sem marca d'água (instantâneo!)
    if (/tiktok\.com/i.test(link)) {
      baixou = baixarTikTokDireto(link, brutoMp4);
    }

    // 2. Fallback (ou Instagram / YouTube / Reels): yt-dlp com --force-ipv4
    if (!baixou) {
      await baixarComYtDlp(link, brutoMp4);
      baixou = fs.existsSync(brutoMp4) && fs.statSync(brutoMp4).size > 5000;
    }

    if (!baixou) throw new Error('Não foi possível baixar o vídeo');

    const compactou = await compactarMp4(brutoMp4, finalMp4);
    const arquivoEnvio = compactou ? finalMp4 : brutoMp4;

    await sock.sendMessage(destino, {
      video: fs.readFileSync(arquivoEnvio),
      caption: '📥 *Download concluído!*'
    }, { quoted: msg });

    if (destino !== from) await responder('📩 Enviado no seu PV!');
    return true;
  } catch (e) {
    await reagir('❌');
    return responder('❌ Não consegui baixar esse link (pode ser conta privada ou link expirado).');
  } finally {
    [brutoMp4, finalMp4].forEach(f => { try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {} });
  }
}

module.exports = { comandosDownloads };
