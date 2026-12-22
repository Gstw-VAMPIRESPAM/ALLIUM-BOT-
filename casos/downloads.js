const { execFile, execFileSync, exec } = require('child_process');
const fs = require('fs');
const config = require('../config');
const { lerConfig } = require('./sistema');

function limparLinkSocial(url) {
  try {
    const u = new URL(url);
    if (/instagram\.com/i.test(u.hostname)) {
      return u.origin + u.pathname; // Remove ?igsh=... que quebra o extractor
    }
  } catch {}
  return url;
}

function baixarTikTokDireto(url, destinoBruto) {
  try {
    const proto = 'https:/' + '/';
    const api = proto + 'www.tikwm' + '.com/api/?url=' + encodeURIComponent(url);
    const out = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '12', api], { encoding: 'utf8' });
    const j = JSON.parse(out || '{}');
    const videoUrl = j?.data?.play || j?.data?.wmplay;
    if (videoUrl && videoUrl.startsWith('http')) {
      execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '35', videoUrl, '-o', destinoBruto]);
      return fs.existsSync(destinoBruto) && fs.statSync(destinoBruto).size > 10000;
    }
  } catch {}
  return false;
}

function baixarViaCobalt(url, destinoBruto) {
  try {
    const proto = 'https:/' + '/';
    const api = proto + 'api.cobalt' + '.tools/';
    const body = JSON.stringify({ url, videoQuality: '720' });
    const out = execFileSync('curl', [
      '-4', '-s', '-L', '-k', '--max-time', '15',
      '-H', 'Accept: application/json',
      '-H', 'Content-Type: application/json',
      '-X', 'POST', '-d', body, api
    ], { encoding: 'utf8' });
    const j = JSON.parse(out || '{}');
    if (j?.url && j.url.startsWith('http')) {
      execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '40', j.url, '-o', destinoBruto]);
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
      '--impersonate', 'chrome',
      '-o', destinoBruto,
      url
    ];
    execFile('yt-dlp', args, { timeout: 90000 }, (err) => {
      if (err || !fs.existsSync(destinoBruto)) return reject(err || new Error('Falha no yt-dlp'));
      resolve(true);
    });
  });
}

function compactarMp4(entrada, saida) {
  try {
    if (fs.statSync(entrada).size <= 24 * 1024 * 1024) return Promise.resolve(false);
  } catch {}
  return new Promise((resolve) => {
    const cmd = 'ffmpeg -y -i ' + entrada + ' -c:v libx264 -preset ultrafast -crf 26 -pix_fmt yuv420p -c:a copy ' + saida;
    exec(cmd, { timeout: 60000 }, (err) => resolve(!err && fs.existsSync(saida)));
  });
}

async function comandosDownloads(sock, msg, comando, args, texto, from, remetente, responder, reagir) {
  const gatilhos = ['tiktok', 'tt', 'insta', 'ig', 'reels', 'yt', 'youtube', 'shorts', 'video', 'dl', 'baixar'];
  if (!gatilhos.includes(comando)) return false;

  const p = config.prefixo;
  const rawMsg = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '';
  const linkMatch = rawMsg.match(/https?:\/\/\S+/i);
  const linkBruto = linkMatch ? linkMatch[0].trim() : (args[0] || '').trim();

  if (!linkBruto || !linkBruto.startsWith('http')) {
    await reagir('❌');
    return responder('📥 Envie o link do vídeo! Ex: *' + p + comando + ' <link>*');
  }

  const link = limparLinkSocial(linkBruto);
  await reagir('📥');
  const cfg = lerConfig();
  const destino = cfg.pv?.[remetente] ? remetente : from;
  const id = Date.now();
  const brutoMp4 = './dados/dl_raw_' + id + '.mp4';
  const finalMp4 = './dados/dl_hd_' + id + '.mp4';

  try {
    let baixou = false;

    if (/tiktok\.com/i.test(link)) {
      baixou = baixarTikTokDireto(link, brutoMp4);
    }

    if (!baixou) {
      try {
        await baixarComYtDlp(link, brutoMp4);
        baixou = fs.existsSync(brutoMp4) && fs.statSync(brutoMp4).size > 5000;
      } catch {}
    }

    if (!baixou) {
      try {
        execFileSync('yt-dlp', ['--force-ipv4', '--no-check-certificates', '--no-warnings', '-f', 'best', '-o', brutoMp4, link], { timeout: 60000 });
        baixou = fs.existsSync(brutoMp4) && fs.statSync(brutoMp4).size > 5000;
      } catch {}
    }

    if (!baixou) throw new Error('Falha no download');

    const compactou = await compactarMp4(brutoMp4, finalMp4);
    const arquivoEnvio = compactou ? finalMp4 : brutoMp4;

    await sock.sendMessage(destino, {
      video: fs.readFileSync(arquivoEnvio),
      caption: '📥 *Download concluído!*'
    }, { quoted: msg });

    if (destino !== from) await responder('📩 Enviado no seu PV!');
    return true;
  } catch {
    await reagir('❌');
    return responder('❌ Não consegui baixar esse link (verifique se a conta não é privada).');
  } finally {
    [brutoMp4, finalMp4].forEach(f => { try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {} });
  }
}

module.exports = { comandosDownloads };
