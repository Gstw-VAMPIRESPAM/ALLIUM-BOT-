const yts = require('yt-search');
const { execFile, execFileSync } = require('child_process');
const fs = require('fs');
const config = require('../config');
const { lerConfig } = require('./sistema');

const PENDENTES_PLAY = new Map();

function baixarViaPiped(videoUrl, outFile, apenasAudio) {
  try {
    const idMatch = videoUrl.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (!idMatch) return false;
    const vidId = idMatch[1];
    const proto = 'https:' + '//';
    const inst = [
      proto + 'pipedapi.kavin.' + 'rocks/streams/' + vidId,
      proto + 'inv.nadeko.' + 'net/api/v1/videos/' + vidId,
      proto + 'invidious.nerdvpn.' + 'de/api/v1/videos/' + vidId,
      proto + 'pipedapi.adminforge.' + 'de/streams/' + vidId
    ];
    for (const api of inst) {
      try {
        const raw = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', api], { encoding: 'utf8' });
        const j = JSON.parse(raw || '{}');
        if (Array.isArray(j.adaptiveFormats) || Array.isArray(j.formatStreams)) {
          const invSt = apenasAudio ? (j.adaptiveFormats || []).find(f => String(f.type).includes("audio")) : (j.formatStreams || [])[0];
          if (invSt?.url) { execFileSync("curl", ["-4","-s","-L","-k","--max-time","45",invSt.url,"-o",outFile]); if (fs.existsSync(outFile) && fs.statSync(outFile).size > 15000) return true; }
        }
        const stream = apenasAudio
          ? (j.audioStreams || []).sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))[0]
          : (j.videoStreams || []).find(s => s.quality === '480p' && !s.videoOnly) || (j.videoStreams || []).find(s => !s.videoOnly);
        if (stream?.url) {
          execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '45', stream.url, '-o', outFile]);
          if (fs.existsSync(outFile) && fs.statSync(outFile).size > 15000) return true;
        }
      } catch {}
    }
  } catch {}
  return false;
}

function rodarYtDlp(args) {
  return new Promise((resolve, reject) => {
    execFile('yt-dlp', [
      '--force-ipv4',
      '--no-check-certificates',
      '--no-warnings',
      '--geo-bypass',
      '--extractor-args', 'youtube:player_client=ios,web',
      ...args
    ], { timeout: 120000 }, (err) => {
      if (err) return reject(err);
      resolve(true);
    });
  });
}

function norm(s) {
  return (s || '').toLowerCase().normalize('NFD').split('').filter(c => c.charCodeAt(0) < 128).join('');
}

function escolherMelhorVideo(videos, consulta) {
  const palavras = norm(consulta).split(' ').filter(w => w.length > 2);
  const validos = (videos || []).filter(v => v && v.seconds >= 30 && v.seconds <= 720);
  const lista = validos.length ? validos : (videos || []);
  let melhor = lista[0];
  let maiorNota = -1;

  for (const v of lista.slice(0, 8)) {
    const tit = norm(v.title);
    const canal = norm(v.author?.name);
    let nota = 0;
    for (const p of palavras) {
      if (tit.includes(p)) nota += 3;
      if (canal.includes(p)) nota += 1;
    }
    if (tit.includes('official audio') || tit.includes('audio oficial') || tit.includes('lyrics')) nota += 2;
    if (tit.includes('react') || tit.includes('reagindo') || tit.includes('shorts')) nota -= 5;
    if (nota > maiorNota) { maiorNota = nota; melhor = v; }
  }
  return melhor;
}

async function baixarEEnviarPlay(sock, msg, from, destino, video, modo, responder, reagir) {
  const idTemp = Date.now();
  const nomeSeguro = (video.title || 'musica').replace(/[\\/:*?"<>|]/g, '').slice(0, 65).trim();

  if (modo === 'mp4') {
    const saidaVideo = './dados/vid_' + idTemp + '.mp4';
    try {
      await rodarYtDlp([
        '-f', 'best[height<=720][ext=mp4]/best[height<=720]/best',
        '--merge-output-format', 'mp4',
        '--max-filesize', '28M',
        '-o', saidaVideo,
        video.url
      ]);
      if (!fs.existsSync(saidaVideo)) throw new Error('Vídeo não gerado');
      await sock.sendMessage(destino, { video: fs.readFileSync(saidaVideo), caption: '🎬 *' + video.title + '*' }, { quoted: msg });
      if (destino !== from) await responder('📩 Vídeo enviado no seu *privado*!');
    } finally {
      try { if (fs.existsSync(saidaVideo)) fs.unlinkSync(saidaVideo); } catch {}
    }
    return true;
  }

  const rawAud = './dados/play_raw_' + idTemp + '.m4a';
  const thumbJpg = './dados/play_th_' + idTemp + '.jpg';
  const finalMp3 = './dados/play_' + idTemp + '.mp3';

  try {
    await rodarYtDlp(['-f', 'bestaudio/best', '--max-filesize', '24M', '-o', rawAud, video.url]);
    if (!fs.existsSync(rawAud)) throw new Error('Áudio não gerado');

    let thumbBuf = null;
    if (video.thumbnail) {
      try {
        execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', video.thumbnail, '-o', thumbJpg]);
        if (fs.existsSync(thumbJpg) && fs.statSync(thumbJpg).size > 500) {
          thumbBuf = fs.readFileSync(thumbJpg);
        }
      } catch {}
    }

    if (thumbBuf) {
      execFileSync('ffmpeg', [
        '-y', '-loglevel', 'error',
        '-i', rawAud, '-i', thumbJpg,
        '-map', '0:a', '-map', '1:v',
        '-c:a', 'libmp3lame', '-b:a', '128k',
        '-c:v', 'mjpeg', '-id3v2_version', '3',
        '-metadata', 'title=' + nomeSeguro,
        '-metadata', 'artist=' + (video.author?.name || 'Allium Bot'),
        '-metadata:s:v', 'title=Album cover',
        '-metadata:s:v', 'comment=Cover (front)',
        finalMp3
      ], { timeout: 60000 });
    } else {
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', rawAud, '-c:a', 'libmp3lame', '-b:a', '128k', finalMp3], { timeout: 60000 });
    }

    const arqFinal = fs.existsSync(finalMp3) ? finalMp3 : rawAud;
    const adReply = {
      title: video.title,
      body: (video.author?.name || 'YouTube') + ' • ' + (video.timestamp || ''),
      mediaType: 1,
      sourceUrl: video.url
    };
    if (thumbBuf) adReply.thumbnail = thumbBuf;

    await sock.sendMessage(destino, {
      audio: fs.readFileSync(arqFinal),
      mimetype: 'audio/mpeg',
      fileName: nomeSeguro + '.mp3',
      ptt: false,
      contextInfo: { externalAdReply: adReply }
    }, { quoted: msg });

    if (destino !== from) await responder('📩 Música enviada no seu *privado*!');
    return true;
  } finally {
    [rawAud, thumbJpg, finalMp3].forEach(f => { try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {} });
  }
}

async function comandosPlay(sock, msg, comando, texto, from, remetente, responder, reagir) {
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim().toLowerCase();
  const userClean = (remetente || from).split(':')[0];
  const chavePend = from + '_' + userClean;

  if (PENDENTES_PLAY.has(chavePend)) {
    const escolha = rawTxt.replace(/^[^a-z0-9]+/, '');
    if (['1', 'mp3', 'audio', '2', 'mp4', 'video'].includes(escolha)) {
      const pend = PENDENTES_PLAY.get(chavePend);
      PENDENTES_PLAY.delete(chavePend);
      const modo = ['2', 'mp4', 'video'].includes(escolha) ? 'mp4' : 'mp3';
      await reagir(modo === 'mp4' ? '🎬' : '🎧');
      try {
        return await baixarEEnviarPlay(sock, msg, from, pend.destino, pend.video, modo, responder, reagir);
      } catch {
        await reagir('❌');
        return responder('❌ Falha ao baixar mídia. Tente novamente!');
      }
    }
  }

  if (!['play', 'play2', 'play3', 'playcanal', 'mp3', 'mp4'].includes(comando)) return false;

  const p = config.prefixo;
  if (!texto) {
    await reagir('❌');
    return responder('🎵 Digite o nome da música! Ex: *' + p + 'play Linkin Park Numb*');
  }

  await reagir('🔎');
  const cfg = lerConfig();
  const destino = cfg.pv?.[remetente] ? remetente : from;

  let modoDireto = null;
  let queryLimpa = texto;
  if (comando === 'play2' || comando === 'mp4' || /^mp4\s+/i.test(texto) || /^video\s+/i.test(texto)) {
    modoDireto = 'mp4';
    queryLimpa = texto.replace(/^(mp4|video)\s+/i, '').trim();
  } else if (comando === 'play3' || /^mp3\s+/i.test(texto) || /^audio\s+/i.test(texto)) {
    modoDireto = 'mp3';
    queryLimpa = texto.replace(/^(mp3|audio)\s+/i, '').trim();
  }

  try {
    let video = null;
    if (/^https?:\/\//i.test(queryLimpa)) {
      const mId = queryLimpa.match(/(?:v=|youtu\.be\/|shorts\/)([a-zA-Z0-9_-]{11})/);
      if (mId) {
        try { const byId = await yts({ videoId: mId[1] }); if (byId?.title) video = byId; } catch {}
      }
      if (!video) video = { title: 'Vídeo YouTube', url: queryLimpa, timestamp: '', thumbnail: '', author: { name: 'YouTube' } };
    } else {
      let canalFiltro = '';
      let termoReal = queryLimpa;
      if (queryLimpa.includes('|')) {
        const partesP = queryLimpa.split('|').map(s => s.trim());
        if (comando === 'playcanal') { canalFiltro = partesP[0]; termoReal = partesP[1] || partesP[0]; }
        else { termoReal = partesP[0]; canalFiltro = partesP[1] || ''; }
      }
      const busca = await yts(canalFiltro ? (termoReal + ' ' + canalFiltro) : termoReal);
      let listaVids = busca?.videos || [];
      if (canalFiltro) {
        const cfNorm = norm(canalFiltro);
        const doCanal = listaVids.filter(v => norm(v.author?.name).includes(cfNorm));
        if (doCanal.length) listaVids = doCanal;
      }
      video = escolherMelhorVideo(listaVids, termoReal);
    }
    if (!video) throw new Error('Não encontrado');

    if (modoDireto) {
      await reagir(modoDireto === 'mp4' ? '🎬' : '🎧');
      if (video.thumbnail) await sock.sendMessage(destino, {
        image: { url: video.thumbnail },
        caption: '🎶 *' + video.title + '*\n👤 *Canal:* ' + video.author.name + ' | ⏱️ *' + video.timestamp + '*\n⏳ _Baixando ' + modoDireto.toUpperCase() + '..._'
      }, { quoted: msg });
      return await baixarEEnviarPlay(sock, msg, from, destino, video, modoDireto, responder, reagir);
    }

    PENDENTES_PLAY.set(chavePend, { video, destino, expira: Date.now() + 120000 });
    await sock.sendMessage(destino, {
      image: { url: video.thumbnail },
      caption:
        '🎶 *' + video.title + '*\n' +
        '👤 *Canal:* ' + video.author.name + ' | ⏱️ *Duração:* ' + video.timestamp + '\n\n' +
        '📥 *Como deseja baixar?*\n' +
        '1️⃣ *' + p + 'mp3* (ou responda *1*) — Áudio MP3 com Capa\n' +
        '2️⃣ *' + p + 'mp4* (ou responda *2*) — Vídeo MP4'
    }, { quoted: msg });
    return true;
  } catch {
    await reagir('❌');
    return responder('❌ Não encontrei essa música agora.');
  }
}

module.exports = { comandosPlay };
