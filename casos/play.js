const yts = require('yt-search');
const { execFile } = require('child_process');
const fs = require('fs');
const config = require('../config');
const { lerConfig } = require('./sistema');

function rodarYtDlp(args) {
  return new Promise((resolve, reject) => {
    execFile('yt-dlp', args, { timeout: 60000 }, (err) => {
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
  const validos = (videos || []).filter(v => v && v.seconds >= 45 && v.seconds <= 600);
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
    if (tit.includes('official audio') || tit.includes('audio oficial') || tit.includes('lyrics') || tit.includes('letra')) nota += 2;
    if (tit.includes('react') || tit.includes('reagindo') || tit.includes('shorts')) nota -= 5;

    if (nota > maiorNota) {
      maiorNota = nota;
      melhor = v;
    }
  }
  return melhor;
}

async function comandosPlay(sock, msg, comando, texto, from, remetente, responder, reagir) {
  if (!['play', 'play2', 'play3'].includes(comando)) return false;

  const p = config.prefixo;
  if (!texto) {
    await reagir('❌');
    return responder('🎵 Digite o nome da música e cantor! Ex: *' + p + comando + ' Linkin Park Numb*');
  }

  await reagir('🎵');
  const cfg = lerConfig();
  const destino = cfg.pv?.[remetente] ? remetente : from;
  const idTemp = Date.now();

  try {
    const termoBusca = comando === 'play2' ? texto : texto + ' audio';
    const busca = await yts(termoBusca);
    const video = escolherMelhorVideo(busca?.videos, texto);
    if (!video) throw new Error('Vídeo não encontrado');

    const capaTxt = '🎶 *' + video.title + '*\n' +
      '👤 *Canal:* ' + video.author.name + ' | ⏱️ *Duração:* ' + video.timestamp + '\n' +
      '⏳ _Baixando (' + comando.toUpperCase() + ')..._';

    await sock.sendMessage(destino, { image: { url: video.thumbnail }, caption: capaTxt }, { quoted: msg });

    if (comando === 'play' || comando === 'play3') {
      const saidaAudio = './dados/play_' + idTemp + '.m4a';
      const formato = comando === 'play3' ? 'worstaudio[ext=m4a]/bestaudio[ext=m4a]/bestaudio' : 'bestaudio[ext=m4a]/bestaudio';
      await rodarYtDlp(['-f', formato, '--max-filesize', '18M', '-o', saidaAudio, video.url]);

      if (!fs.existsSync(saidaAudio)) throw new Error('Arquivo não gerado');
      await sock.sendMessage(destino, { audio: fs.readFileSync(saidaAudio), mimetype: 'audio/mp4', ptt: false }, { quoted: msg });
      fs.unlinkSync(saidaAudio);
      if (destino !== from) await responder('📩 Música enviada no seu *privado*!');
      return true;
    }

    if (comando === 'play2') {
      const saidaVideo = './dados/vid_' + idTemp + '.mp4';
      await rodarYtDlp(['-f', 'best[height<=480][ext=mp4]/best[ext=mp4]', '--max-filesize', '18M', '-o', saidaVideo, video.url]);

      if (!fs.existsSync(saidaVideo)) throw new Error('Vídeo não gerado');
      await sock.sendMessage(destino, { video: fs.readFileSync(saidaVideo), caption: '🎬 *' + video.title + '*' }, { quoted: msg });
      fs.unlinkSync(saidaVideo);
      if (destino !== from) await responder('📩 Vídeo enviado no seu *privado*!');
      return true;
    }
  } catch {
    await reagir('❌');
    await responder('❌ Não consegui baixar essa música agora. Tente colocar o nome do cantor junto!');
  }

  return true;
}

module.exports = { comandosPlay };
