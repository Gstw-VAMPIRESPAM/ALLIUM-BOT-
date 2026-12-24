const fs = require('fs');
const path = require('path');
const { execFileSync, execFile } = require('child_process');
function runAsync(cmd, args, timeout = 60000) {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout }, (err, stdout) => resolve({ ok: !err, out: String(stdout || '') }));
  });
}
const config = require('../config');

const PENDENTES_PLAY = new Map();

function buscarVideoCurl4(query) {
  const proto = 'https:' + '//';
  // 1. Busca direta no YouTube via curl -4 (imune a erro IPv6 no Termux!)
  try {
    const u = proto + 'www.youtube.' + 'com/results?search_query=' + encodeURIComponent(query);
    const html = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', '-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36', u], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    const m = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"[\s\S]{0,600}?"title":\{"runs":\[\{"text":"([^"]+)"/);
    if (m && m[1]) {
      const id = m[1];
      const titulo = m[2].replace(/\\u0026/g, '&').replace(/\\"/g, '"');
      return {
        id,
        title: titulo,
        url: proto + 'www.youtube.' + 'com/watch?v=' + id,
        timestamp: '?',
        author: { name: (html.match(/"ownerText":\{"runs":\[\{"text":"([^"]+)"/)?.[1] || (titulo.includes(' - ') ? titulo.split(' - ')[0].trim() : 'Allium Bot')) },
        thumbnail: proto + 'i.ytimg.' + 'com/vi/' + id + '/hqdefault.jpg'
      };
    }
  } catch {}

  // 2. Fallback via yt-dlp ytsearch1
  try {
    const linha = execFileSync('yt-dlp', [
      '--force-ipv4', '--no-warnings', '--no-check-certificates',
      '--print', '%(id)s|||%(title)s|||%(duration_string)s|||%(uploader)s',
      'ytsearch1:' + query
    ], { encoding: 'utf8', timeout: 20000 }).trim().split('\n')[0];
    const [id, title, dur, canal] = linha.split('|||');
    if (id && id.length === 11) {
      return {
        id,
        title: title || query,
        url: proto + 'www.youtube.' + 'com/watch?v=' + id,
        timestamp: dur || '?',
        author: { name: canal || 'YouTube' },
        thumbnail: proto + 'i.ytimg.' + 'com/vi/' + id + '/hqdefault.jpg'
      };
    }
  } catch {}

  return null;
}

async function baixarMidiaTedStyle(video, outFile, apenasAudio) {
  const proto = 'https:' + '//';

  // Motor 1: yt-dlp atualizado com client tv_embedded / web_safari (funciona sem PO Token na maioria das redes)
  try {
    const cookieArgs = fs.existsSync('./cookies.txt') ? ['--cookies', './cookies.txt'] : [];
    const argsYt = apenasAudio
      ? ['--no-check-certificates', '--no-warnings', ...cookieArgs, '--extractor-args', 'youtube:player_client=tv_embedded,web_safari', '-f', 'bestaudio/best', '-x', '--audio-format', 'mp3', '--audio-quality', '128K', '-o', outFile, video.url]
      : ['--no-check-certificates', '--no-warnings', ...cookieArgs, '--extractor-args', 'youtube:player_client=tv_embedded,web_safari', '-f', 'best[height<=480][ext=mp4]/best[ext=mp4]/best', '--merge-output-format', 'mp4', '-o', outFile, video.url];
    await runAsync('yt-dlp', argsYt, 45000);
    if (fs.existsSync(outFile) && fs.statSync(outFile).size > 15000) return true;
  } catch {}

  // Motor 2: RyzenAPI / FastDL / Siputzx / Vreden / GiftedTech
  const apis = apenasAudio
    ? [
        proto + 'api.ryzendesu.vip/api/downloader/ytmp3?url=' + encodeURIComponent(video.url),
        proto + 'api.siputzx.my.' + 'id/api/d/ytmp3?url=' + encodeURIComponent(video.url),
        proto + 'api.vreden.my.' + 'id/api/ytmp3?url=' + encodeURIComponent(video.url),
        proto + 'api.giftedtech.web.' + 'id/api/download/dlmp3?apikey=gifted&url=' + encodeURIComponent(video.url),
        proto + 'apis.davidcyriltech.my.' + 'id/download/ytmp3?url=' + encodeURIComponent(video.url)
      ]
    : [
        proto + 'api.ryzendesu.vip/api/downloader/ytmp4?url=' + encodeURIComponent(video.url),
        proto + 'api.siputzx.my.' + 'id/api/d/ytmp4?url=' + encodeURIComponent(video.url),
        proto + 'api.vreden.my.' + 'id/api/ytmp4?url=' + encodeURIComponent(video.url),
        proto + 'api.giftedtech.web.' + 'id/api/download/dlmp4?apikey=gifted&url=' + encodeURIComponent(video.url),
        proto + 'apis.davidcyriltech.my.' + 'id/download/ytmp4?url=' + encodeURIComponent(video.url)
      ];

  for (const api of apis) {
    try {
      const resOut = (await runAsync('curl', ['-s', '-L', '-k', '--max-time', '15', '-A', 'Mozilla/5.0', api], 18000)).out;
      const j = JSON.parse(resOut || '{}');
      const link = j?.url || j?.result?.download?.url || j?.result?.download_url || j?.result?.url || j?.result?.downloadUrl || j?.data?.dl || j?.data?.url;
      if (link && String(link).startsWith('http')) {
        await runAsync('curl', ['-s', '-L', '-k', '--max-time', '60', '-A', 'Mozilla/5.0', link, '-o', outFile], 65000);
        if (fs.existsSync(outFile) && fs.statSync(outFile).size > 15000) return true;
      }
    } catch {}
  }

  // Motor 3: OceanSaver / Loader.to
  try {
    const fmt = apenasAudio ? 'mp3' : '720';
    const initUrl = proto + 'p.oceansaver.' + 'in/ajax/download.php?format=' + fmt + '&url=' + encodeURIComponent(video.url);
    const initRes = JSON.parse((await runAsync('curl', ['-s', '-L', '-k', '--max-time', '12', initUrl], 14000)).out || '{}');
    if (initRes?.id) {
      const progUrl = proto + 'p.oceansaver.' + 'in/ajax/progress.php?id=' + initRes.id;
      for (let t = 0; t < 15; t++) {
        await new Promise(r => setTimeout(r, 1000));
        const pr = JSON.parse((await runAsync('curl', ['-s', '-L', '-k', '--max-time', '10', progUrl], 12000)).out || '{}');
        if (pr?.download_url && String(pr.download_url).startsWith('http')) {
          await runAsync('curl', ['-s', '-L', '-k', '--max-time', '60', pr.download_url, '-o', outFile], 65000);
          if (fs.existsSync(outFile) && fs.statSync(outFile).size > 15000) return true;
          break;
        }
      }
    }
  } catch {}

  return false;
}

async function entregarPlay(sock, from, msg, video, apenasAudio, responder, reagir, comoDoc = false) {
  await reagir('⏳');
  const id = Date.now();
  const ext = apenasAudio ? 'mp3' : 'mp4';
  const rawOut = path.join('./dados', 'play_' + id + '.' + ext);
  const finalOut = path.join('./dados', 'play_cap_' + id + '.mp3');
  const capaJpg = path.join('./dados', 'play_img_' + id + '.jpg');

  try {
    const ok = await baixarMidiaTedStyle(video, rawOut, apenasAudio);
    if (!ok) return responder('❌ Não consegui baixar agora. Tente outro título ou tente novamente!');

    if (apenasAudio) {
      let envioMp3 = rawOut;
      try {
        await runAsync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', video.thumbnail, '-o', capaJpg], 12000);
        const temCapa = fs.existsSync(capaJpg) && fs.statSync(capaJpg).size > 1000;
        const ffArgs = temCapa
          ? ['-y', '-i', rawOut, '-i', capaJpg, '-map', '0:a', '-map', '1:v', '-acodec', 'libmp3lame', '-b:a', '128k', '-c:v', 'mjpeg', '-id3v2_version', '3', '-metadata', 'title=' + video.title, '-metadata', 'artist=' + (video.author?.name || 'Allium Bot'), '-metadata:s:v', 'title=Album cover', '-metadata:s:v', 'comment=Cover (front)', finalOut]
          : ['-y', '-i', rawOut, '-vn', '-acodec', 'libmp3lame', '-b:a', '128k', '-id3v2_version', '3', '-metadata', 'title=' + video.title, '-metadata', 'artist=' + (video.author?.name || 'Allium Bot'), finalOut];
        await runAsync('ffmpeg', ffArgs, 35000);
        if (fs.existsSync(finalOut) && fs.statSync(finalOut).size > 15000) envioMp3 = finalOut;
      } catch {}

      const nomeLimpo = String(video.title || 'musica').replace(/[\\/:*?"<>|]/g, '').slice(0, 60).trim() + '.mp3';
      if (comoDoc) {
        await sock.sendMessage(from, {
          document: { url: envioMp3 },
          mimetype: 'audio/mpeg',
          fileName: nomeLimpo
        }, { quoted: msg });
      } else {
        await sock.sendMessage(from, {
          audio: fs.readFileSync(envioMp3),
          mimetype: 'audio/mpeg',
          fileName: nomeLimpo
        }, { quoted: msg });
      }
    } else {
      await sock.sendMessage(from, {
        video: fs.readFileSync(rawOut),
        caption: '🎬 *' + video.title + '*'
      }, { quoted: msg });
    }
    await reagir('✅');
    return true;
  } finally {
    [rawOut, finalOut, capaJpg].forEach(f => { try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {} });
  }
}

async function comandosPlay(arg1, arg2, arg3, arg4, arg5, arg6, arg7, arg8) {
  const opts = (arg1 && arg1.sock)
    ? arg1
    : { sock: arg1, msg: arg2, comando: arg3, texto: arg4, from: arg5, responder: arg7, reagir: arg8 };
  const { sock, from, msg, comando, texto, responder, reagir } = opts;
  const p = config.prefixo;
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const rem = msg?.key?.participant || msg?.key?.remoteJid || from;
  const chave = from + '_' + rem;

  // Intercepta escolha 1 (MP3) ou 2 (MP4) após *play
  if (PENDENTES_PLAY.has(chave)) {
    const esc = rawTxt.replace(/^[^a-zA-Z0-9]+/, '').trim().toLowerCase();
    if (['1', 'mp3', 'audio', '2', 'mp4', 'video', '3', 'doc', 'arquivo'].includes(esc)) {
      const pend = PENDENTES_PLAY.get(chave);
      PENDENTES_PLAY.delete(chave);
      const ehDoc = ['3', 'doc', 'arquivo'].includes(esc);
      const ehAudio = ehDoc || ['1', 'mp3', 'audio'].includes(esc);
      return await entregarPlay(sock, from, msg, pend.video, ehAudio, responder, reagir, ehDoc);
    }
  }

  if (!['play', 'play2', 'play3', 'musica', 'tocar'].includes(comando)) return false;

  const query = (rawTxt ? rawTxt.replace(/^\S+\s*/, '') : (texto || '')).trim();
  if (!query) return responder('🎵 Digite o nome da música! Ex: *' + p + 'play rei dos ratos*');

  await reagir('🔎');
  const video = buscarVideoCurl4(query);
  if (!video) return responder('❌ Não encontrei resultados para *"' + query + '"*.');

  // *play2 baixa vídeo direto | *play3 baixa áudio direto
  if (comando === 'play2') return await entregarPlay(sock, from, msg, video, false, responder, reagir);
  if (comando === 'play3') return await entregarPlay(sock, from, msg, video, true, responder, reagir);

  PENDENTES_PLAY.set(chave, { video, expira: Date.now() + 120000 });
  const legenda =
    '🎵 *' + video.title + '*\n' +
    '👤 *Canal:* ' + video.author.name + ' | ⏱️ *Duração:* ' + video.timestamp + '\n\n' +
    '📥 *Como deseja baixar?*\n' +
    '*' + p + '1* ➔ 🎵 *MP3* (Arquivo c/ Nome Real e Capa)\n' +
    '*' + p + '2* ➔ 🎬 *MP4* (Vídeo)\n\n' +
    '👉 _Responda *' + p + '1* ou *' + p + '2*!_';

  try {
    await sock.sendMessage(from, { image: { url: video.thumbnail }, caption: legenda }, { quoted: msg });
    return true;
  } catch {
    return responder(legenda);
  }
}

module.exports = { comandosPlay };
