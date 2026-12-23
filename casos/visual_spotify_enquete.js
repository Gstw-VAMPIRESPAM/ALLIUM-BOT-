const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const { comandosPlay } = require('./play');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }

function runAsync(cmd, args, timeout = 20000) {
  return new Promise(resolve => {
    execFile(cmd, args, { timeout }, (err, stdout) => resolve({ ok: !err, out: String(stdout || '') }));
  });
}

async function comandoVisualSpotifyEnquete({ sock, from, remetente, msg, comando, responder, reagir }) {
  const p = config.prefixo || '*';
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const resto = rawTxt.replace(/^\S+\s*/, '').trim();

  // 1. *card — Gera Cartão de Perfil Visual em PNG via FFmpeg (Foto + Nome + Título + Saldo)
  if (comando === 'card' || comando === 'cartao') {
    await reagir('🪪');
    const db = lerDb();
    const u = db[remetente] || {};
    const nome = String(u.nome || msg?.pushName || 'Vampiro').replace(/[':]/g, '');
    const titulo = String(u.titulo || 'Recém-Transformado').replace(/[':]/g, '');
    const nivel = u.nivel || 1;
    const saldo = fmtNum(u.sangue || 0);
    const pvp = u.vitoriasPvp || 0;

    const id = Date.now();
    const fotoTmp = path.join('./dados', 'av_' + id + '.jpg');
    const cardPng = path.join('./dados', 'card_' + id + '.png');

    try {
      let temFoto = false;
      try {
        const pp = await sock.profilePictureUrl(remetente.split(':')[0], 'image');
        if (pp) {
          await runAsync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', pp, '-o', fotoTmp], 12000);
          temFoto = fs.existsSync(fotoTmp) && fs.statSync(fotoTmp).size > 1000;
        }
      } catch {}

      const drawTxt =
        `drawtext=text='ALLIUM VAMPIRE CARD':fontcolor=#ff4d6d:fontsize=30:x=270:y=45,` +
        `drawtext=text='${nome}':fontcolor=white:fontsize=36:x=270:y=105,` +
        `drawtext=text='Titulo\\: ${titulo}':fontcolor=#f8bbd0:fontsize=24:x=270:y=160,` +
        `drawtext=text='Nivel\\: ${nivel}  |  Vitorias PvP\\: ${pvp}':fontcolor=#ffd166:fontsize=24:x=270:y=210,` +
        `drawtext=text='Sangue\\: ${saldo}':fontcolor=#ff758f:fontsize=28:x=270:y=265`;

      const ffArgs = temFoto
        ? ['-y', '-f', 'lavfi', '-i', 'color=c=#14091a:s=900x360', '-i', fotoTmp, '-filter_complex', `[1:v]scale=200:200[av];[0:v][av]overlay=35:80,${drawTxt}`, '-frames:v', '1', cardPng]
        : ['-y', '-f', 'lavfi', '-i', 'color=c=#14091a:s=900x360', '-vf', drawTxt, '-frames:v', '1', cardPng];

      await runAsync('ffmpeg', ffArgs, 20000);
      if (fs.existsSync(cardPng) && fs.statSync(cardPng).size > 1000) {
        await sock.sendMessage(from, {
          image: fs.readFileSync(cardPng),
          caption: '🪪 *Cartão Oficial de ' + (u.nome || msg?.pushName || 'Vampiro') + '*'
        }, { quoted: msg });
        return true;
      }
      return responder('❌ Não consegui renderizar o cartão visual agora.');
    } finally {
      [fotoTmp, cardPng].forEach(f => { try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {} });
    }
  }

  // 2. *spotify [nome da música ou link Spotify] — Busca título no Spotify e baixa MP3 com capa!
  if (comando === 'spotify' || comando === 'sp') {
    if (!resto) return responder('🎧 Use: *' + p + 'spotify [nome da música ou link]*');
    await reagir('🎧');
    let queryFinal = resto;
    if (/open\.spotify\.com/i.test(resto)) {
      const resCurl = await runAsync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', '-A', 'Mozilla/5.0', resto], 12000);
      const mTitle = resCurl.out.match(/<title>([^<]+)<\/title>/i);
      if (mTitle?.[1]) {
        queryFinal = mTitle[1].replace(/\| Spotify.*/i, '').replace(/- song and lyrics by/i, '').trim();
      }
    }
    return await comandosPlay({ sock, from, msg, comando: 'play3', texto: queryFinal, responder, reagir });
  }

  // 3. *enquete Pergunta | Opção 1 | Opção 2 — Cria Enquete Nativa clicável do WhatsApp!
  if (comando === 'enquete' || comando === 'votacao') {
    const partes = resto.split('|').map(x => x.trim()).filter(Boolean);
    if (partes.length < 3) {
      return responder('📊 Use: *' + p + 'enquete Pergunta | Opção 1 | Opção 2*\nEx: *' + p + 'enquete Qual jogo hoje? | Brawl Stars | Roblox | Termo*');
    }
    const pergunta = partes[0].slice(0, 120);
    const opcoes = partes.slice(1, 7).map(o => o.slice(0, 80));
    await sock.sendMessage(from, {
      poll: {
        name: '📊 ' + pergunta,
        values: opcoes,
        selectableCount: 1
      }
    }, { quoted: msg });
    return true;
  }

  return false;
}

module.exports = { comandoVisualSpotifyEnquete };
