const { lerDbRapido, salvarDbRapido } = require('./cache_db');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const config = require('../config');
const { comandosPlay } = require('./play');
const caminhoDb = './dados/usuarios.json';
const caminhoClas = './dados/clas.json';

function lerDb() { return lerDbRapido(); }
function lerClas() { return fs.existsSync(caminhoClas) ? JSON.parse(fs.readFileSync(caminhoClas)) : {}; }

function limparTextoFfmpeg(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/[':\\[\];,%]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function fmtEscala(valor) {
  const num = Number(valor || 0);
  if (!isFinite(num) || num < 1e6) {
    return Math.floor(num).toLocaleString('pt-BR');
  }
  const sufixos = [
    '', 'K', 'M', 'B', 'T',
    'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No',
    'Dc', 'Ud', 'Dd', 'Td', 'Qad', 'Qid', 'Sxd', 'Spd', 'Ocd', 'Nod', 'Vg'
  ];
  const tier = Math.floor(Math.log10(Math.abs(num)) / 3);
  if (tier >= sufixos.length) return num.toExponential(2);
  const escala = Math.pow(10, tier * 3);
  const reduzido = (num / escala).toFixed(2).replace('.', ',');
  return reduzido + ' ' + sufixos[tier];
}

function runAsync(cmd, args, timeout = 15000) {
  return new Promise(resolve => {
    execFile(cmd, args, { timeout }, (err, stdout, stderr) => resolve({ ok: !err, out: String(stdout || ''), err: String(stderr || '') }));
  });
}

function comTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))
  ]);
}

async function comandoVisualSpotifyEnquete({ sock, from, remetente, msg, comando, responder, reagir }) {
  const p = config.prefixo || '*';
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const resto = rawTxt.replace(/^\S+\s*/, '').trim();

  if (comando === 'card' || comando === 'cartao') {
    reagir('🪪').catch(() => {});
    const db = lerDb();
    const clas = lerClas();
    const u = db[remetente] || {};

    const nomeRaw = String(u.nome || msg?.pushName || 'Vampiro');
    const tituloEquipado = String(u.titulo || 'Recém-Transformado');
    const totalTitulos = Array.isArray(u.titulosObtidos) ? u.titulosObtidos.length : 0;
    const nivel = u.nivel || 1;
    const xpAtual = u.xp || 0;
    const xpProx = nivel * 100;
    const pvp = u.vitoriasPvp || u.duelosVencidos || 0;
    const saldoFmt = fmtEscala(u.sangue || 0);

    const rankingGlobal = Object.entries(db)
      .sort((a, b) => (b[1]?.sangue || 0) - (a[1]?.sangue || 0));
    const posGlobal = rankingGlobal.findIndex(([id]) => id === remetente) + 1;
    const rankGlobalTxt = posGlobal > 0 ? '#' + posGlobal : '-';

    const listaClas = Object.values(clas).sort((a, b) => ((b.nivel || 1) * 1e15 + (b.cofre || 0)) - ((a.nivel || 1) * 1e15 + (a.cofre || 0)));
    let claNome = 'Sem Cla';
    let claCargo = '-';
    let claRank = '-';

    for (let i = 0; i < listaClas.length; i++) {
      const c = listaClas[i];
      const ehLider = c.lider === remetente;
      const ehMembro = Array.isArray(c.membros) && c.membros.includes(remetente);
      if (ehLider || ehMembro) {
        claNome = c.nome || 'Cla';
        claCargo = ehLider ? 'Lider' : 'Membro';
        claRank = '#' + (i + 1) + ' (Nv.' + (c.nivel || 1) + ')';
        break;
      }
    }

    const tmpId = Date.now() + '_' + Math.floor(Math.random() * 9999);
    const tmpAvatar = './dados/tmp_av_' + tmpId + '.jpg';
    const tmpCard = './dados/tmp_card_' + tmpId + '.png';
    let temFoto = false;

    try {
      const jidFoto = (msg.key?.participantAlt && msg.key.participantAlt.includes('@s.whatsapp.net'))
        ? msg.key.participantAlt
        : remetente.split(':')[0];
      const ppUrl = await comTimeout(sock.profilePictureUrl(jidFoto, 'image'), 2500);
      if (ppUrl) {
        await runAsync('curl', ['-s', '-L', '-k', '--max-time', '4', '-o', tmpAvatar, ppUrl], 5000);
        if (fs.existsSync(tmpAvatar) && fs.statSync(tmpAvatar).size > 500) {
          temFoto = true;
        }
      }
    } catch {}

    const nomeLimpo = (limparTextoFfmpeg(nomeRaw) || 'Vampiro').slice(0, 22);
    const tituloLimpo = (limparTextoFfmpeg(tituloEquipado) || 'Recem-Transformado').slice(0, 34);
    const claLimpo = (claNome === 'Sem Cla' ? 'Sem Cla' : (limparTextoFfmpeg(claNome) || 'Cla Imperial')).slice(0, 20);
    const saldoLimpo = limparTextoFfmpeg(saldoFmt.replace(",", "."));
    const xpLimpo = limparTextoFfmpeg(fmtEscala(xpAtual) + ' / ' + fmtEscala(xpProx));
    const terrObj = fs.existsSync("./dados/territorios.json") ? JSON.parse(fs.readFileSync("./dados/territorios.json")) : {}; const qtdTerr = claNome !== "Sem Cla" ? Object.values(terrObj).filter(t => t.donoCla === claNome.toLowerCase()).length : 0; const pctXp = Math.min(10, Math.round((xpAtual / Math.max(1, xpProx)) * 10)); const barraXp = "|".repeat(pctXp) + ".".repeat(10 - pctXp); const coroasTxt = Math.min(5, u.coroas || 0) + "/5  |  Territorios " + qtdTerr + "/10";

    const textos = [
      `drawtext=fontfile=/system/fonts/Roboto-Regular.ttf:text='ALLIUM VAMPIRE CARD  |  TOP GLOBAL ${rankGlobalTxt}':fontcolor=#f472b6:fontsize=18:x=32:y=22`,
      `drawtext=fontfile=/system/fonts/Roboto-Regular.ttf:text='${nomeLimpo}':fontcolor=#ffffff:fontsize=36:x=282:y=72`,
      `drawtext=fontfile=/system/fonts/Roboto-Regular.ttf:text='Titulo Equipado - ${tituloLimpo}':fontcolor=#e9d5ff:fontsize=20:x=282:y=118`,
      `drawtext=fontfile=/system/fonts/Roboto-Regular.ttf:text='Nivel ${nivel}   |   XP [${barraXp}] ${xpLimpo}   |   PvP ${pvp}':fontcolor=#f3e8ff:fontsize=19:x=282:y=168`,
      `drawtext=fontfile=/system/fonts/Roboto-Regular.ttf:text='Cla ${claLimpo}   |   Cargo ${claCargo}':fontcolor=#f3e8ff:fontsize=19:x=282:y=202`,
      `drawtext=fontfile=/system/fonts/Roboto-Regular.ttf:text='Rank do Cla ${claRank}   |   Titulos ${totalTitulos}':fontcolor=#f3e8ff:fontsize=19:x=282:y=236`,
      `drawtext=fontfile=/system/fonts/Roboto-Regular.ttf:text='Coroas ${coroasTxt}':fontcolor=#fde047:fontsize=18:x=282:y=268`,
      `drawtext=fontfile=/system/fonts/Roboto-Regular.ttf:text='SALDO DE SANGUE':fontcolor=#f9a8d4:fontsize=16:x=298:y=326`,
      `drawtext=fontfile=/system/fonts/Roboto-Regular.ttf:text='${saldoLimpo}':fontcolor=#ffffff:fontsize=34:x=298:y=348`,
      `drawtext=fontfile=/system/fonts/Roboto-Regular.ttf:text='TOP SERVIDOR ${rankGlobalTxt}':fontcolor=#f9a8d4:fontsize=16:x=52:y=328`,
      `drawtext=fontfile=/system/fonts/Roboto-Regular.ttf:text='CLASSE VAMPIRO':fontcolor=#c084fc:fontsize=16:x=64:y=356`
    ].join(',');

    const baseBoxes = [
      'drawbox=x=6:y=6:w=868:h=418:color=#8a1c54:t=fill',
      'drawbox=x=10:y=10:w=860:h=410:color=#150922:t=fill',
      'drawbox=x=10:y=10:w=860:h=46:color=#2c0d45:t=fill',
      'drawbox=x=32:y=82:w=224:h=224:color=#a82466:t=fill',
      'drawbox=x=38:y=88:w=212:h=212:color=#26103d:t=fill',
      'drawbox=x=282:y=152:w=560:h=2:color=#4f1a75:t=fill',
      'drawbox=x=282:y=302:w=560:h=2:color=#4f1a75:t=fill',
      'drawbox=x=282:y=316:w=560:h=76:color=#220c36:t=fill'
    ].join(',');

    let ffArgs;
    if (temFoto) {
      ffArgs = [
        '-y',
        '-f', 'lavfi', '-i', 'color=c=#0d0614:s=880x430:d=1',
        '-i', tmpAvatar,
        '-filter_complex', `[0:v]${baseBoxes}[bg];[1:v]scale=212:212[av];[bg][av]overlay=38:88,${textos}`,
        '-frames:v', '1', '-update', '1',
        tmpCard
      ];
    } else {
      ffArgs = [
        '-y',
        '-f', 'lavfi', '-i', 'color=c=#0d0614:s=880x430:d=1',
        '-vf', `${baseBoxes},drawtext=fontfile=/system/fonts/Roboto-Regular.ttf:text='ALLIUM':fontcolor=#c084fc:fontsize=34:x=84:y=178,${textos}`,
        '-frames:v', '1', '-update', '1',
        tmpCard
      ];
    }

    const resFf = await runAsync('ffmpeg', ffArgs, 10000);

    try {
      if (resFf.ok && fs.existsSync(tmpCard)) {
        const buf = fs.readFileSync(tmpCard);
        await sock.sendMessage(from, {
          image: buf,
          mimetype: 'image/png',
          caption: [
            '🪪 *Cartão Oficial de ' + nomeRaw + '* (' + rankGlobalTxt + ')',
            '🏷️ *Título Equipado:* _' + tituloEquipado + '_',
            '🏰 *Clã:* ' + claNome + ' (' + claCargo + ' • Rank ' + claRank + ')',
            '🩸 *Saldo:* *' + saldoFmt + ' 🩸*'
          ].join('\n')
        }, { quoted: msg });
        return true;
      }
    } finally {
      try { if (fs.existsSync(tmpAvatar)) fs.unlinkSync(tmpAvatar); } catch {}
      try { if (fs.existsSync(tmpCard)) fs.unlinkSync(tmpCard); } catch {}
    }

    return responder([
      '🪪 *CARTÃO ALLIUM* (' + rankGlobalTxt + ')',
      '👤 *Nome:* ' + nomeRaw,
      '🏷️ *Título Equipado:* _' + tituloEquipado + '_',
      '⭐ *Nível:* ' + nivel + ' (XP: ' + fmtEscala(xpAtual) + '/' + fmtEscala(xpProx) + ')',
      '🏰 *Clã:* ' + claNome + ' | *Cargo:* ' + claCargo + ' | *Rank:* ' + claRank,
      '🩸 *Saldo:* *' + saldoFmt + ' 🩸*'
    ].join('\n'));
  }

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
        if (jOe?.title) queryFinal = jOe.title + (jOe.author_name ? ' ' + jOe.author_name : '');
      } catch {}
    }
    return await comandosPlay({ sock, from, msg, comando: 'play', texto: queryFinal, responder, reagir });
  }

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
