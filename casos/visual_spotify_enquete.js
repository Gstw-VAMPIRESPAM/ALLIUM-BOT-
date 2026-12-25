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

  // 1. *card — Cartão Visual via Jimp (100% compatível com Termux!)
  if (comando === 'card' || comando === 'cartao') {
    await reagir('🪪');
    const db = lerDb();
    const u = db[remetente] || {};
    const nome = String(u.nome || msg?.pushName || 'Vampiro').slice(0, 24);
    const titulo = String(u.titulo || 'Recem-Transformado').slice(0, 28);
    const nivel = u.nivel || 1;
    const saldo = fmtNum(u.sangue || 0);
    const pvp = u.vitoriasPvp || 0;

    try {
      const JimpMod = require('jimp');
      const Jimp = JimpMod.Jimp || JimpMod;
      const card = new Jimp(800, 320, 0x16091eff);
      const borda = new Jimp(784, 304, 0x240e33ff);
      card.composite(borda, 8, 8);

      try {
        const pp = await sock.profilePictureUrl(remetente.split(':')[0], 'image');
        if (pp) {
          const av = await Jimp.read(pp);
          av.resize(200, 200);
          card.composite(av, 35, 60);
        }
      } catch {}

      const font32 = await Jimp.loadFont(Jimp.FONT_SANS_32_WHITE);
      const font16 = await Jimp.loadFont(Jimp.FONT_SANS_16_WHITE);
      card.print(font32, 265, 45, nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
      card.print(font16, 265, 100, 'Titulo: ' + titulo.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
      card.print(font16, 265, 140, 'Nivel: ' + nivel + '   |   Vitorias PvP: ' + pvp);
      card.print(font32, 265, 195, 'Sangue: ' + saldo);

      const buf = await card.getBufferAsync(Jimp.MIME_PNG);
      await sock.sendMessage(from, {
        image: buf,
        caption: '🪪 *CARTÃO OFICIAL ALLIUM*\n👤 *' + (u.nome || msg?.pushName || 'Vampiro') + '* | 🏷️ _' + (u.titulo || 'Recém-Transformado') + '_'
      }, { quoted: msg });
      return true;
    } catch {
      return responder('🪪 *CARTÃO ALLIUM*\n👤 *Nome:* ' + nome + '\n🏷️ *Título:* _' + titulo + '_\n⭐ *Nível:* ' + nivel + ' | ⚔️ *PvP:* ' + pvp + '\n🩸 *Saldo:* *' + saldo + ' 🩸*');
    }
  }

  // 2. *spotify [link ou nome] — Usa oEmbed oficial do Spotify e abre com foto para você confirmar (*1 / *2)!
  if (comando === 'spotify' || comando === 'sp') {
    if (!resto) return responder('🎧 Use: *' + p + 'spotify [nome da música ou link do Spotify]*');
    await reagir('🎧');
    let queryFinal = resto.split('?')[0];
    if (/open\.spotify\.com/i.test(queryFinal)) {
      const proto = 'https:' + '//';
      const oembedUrl = proto + 'open.spotify.' + 'com/oembed?url=' + encodeURIComponent(queryFinal);
      const resOe = await runAsync('curl', ['-s', '-L', '-k', '--max-time', '12', '-A', 'Mozilla/5.0', oembedUrl], 14000);
      try {
        const jOe = JSON.parse(resOe.out || '{}');
        if (jOe?.title) {
          queryFinal = jOe.title + (jOe.author_name ? ' ' + jOe.author_name : '');
        }
      } catch {}
    }
    return await comandosPlay({ sock, from, msg, comando: 'play', texto: queryFinal, responder, reagir });
  }

  // 3. *enquete Pergunta | Opção 1 | Opção 2
  if (comando === 'enquete' || comando === 'votacao') {
    const partes = resto.split('|').map(x => x.trim()).filter(Boolean);
    if (partes.length < 3) return responder('📊 Use: *' + p + 'enquete Pergunta | Opção 1 | Opção 2*');
    await sock.sendMessage(from, {
      poll: { name: '📊 ' + partes[0].slice(0, 120), values: partes.slice(1, 7).map(o => o.slice(0, 80)), selectableCount: 1 }
    }, { quoted: msg });
    return true;
  }

  return false;
}

module.exports = { comandoVisualSpotifyEnquete };
