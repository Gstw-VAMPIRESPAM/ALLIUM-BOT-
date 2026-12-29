const { lerDbRapido, salvarDbRapido } = require('./cache_db');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');

const DESAFIOS_RAPIDOS = new Map();
const PALAVRAS_RAPIDAS = [
  'DRACULA', 'NOSFERATU', 'CASTELVANIA', 'ECLIPSE', 'CARMESIM', 'ALUCARD',
  'MEIANOITE', 'SOMBRAS', 'IMORTAL', 'RELIQUIA', 'VAMPIRO', 'LABIRINTO'
];

// Rotina automática de backup diário e limpeza de arquivos temporários antigos
setInterval(() => {
  try {
    const dbP = './dados/usuarios.json';
    if (fs.existsSync(dbP)) fs.copyFileSync(dbP, './dados/usuarios_backup.json');
    const agora = Date.now();
    for (const arq of fs.readdirSync('./dados')) {
      if (/^(vin_|play_|vid_|dl_|cmp_|cb_|cap_|int_|meme_)/.test(arq)) {
        const full = path.join('./dados', arq);
        const st = fs.statSync(full);
        if (agora - st.mtimeMs > 15 * 60 * 1000) fs.unlinkSync(full);
      }
    }
  } catch {}
}, 30 * 60 * 1000);

async function comandoExtrasIneditos({ sock, from, remetente, msg, comando, responder, reagir }) {
  const p = config.prefixo;
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();

  // 1. Intercepta vencedor do jogo *rapido
  if (DESAFIOS_RAPIDOS.has(from)) {
    const d = DESAFIOS_RAPIDOS.get(from);
    if (Date.now() > d.expira) {
      DESAFIOS_RAPIDOS.delete(from);
    } else if (rawTxt.replace(/^[^a-zA-Z0-9]+/, "").trim().toUpperCase() === d.palavra) {
      DESAFIOS_RAPIDOS.delete(from);
      const tempoSeg = ((Date.now() - d.inicio) / 1000).toFixed(2);
      const premio = crypto.randomInt(500, 1101);
      try {
        const dbP = './dados/usuarios.json';
        const db = fs.existsSync(dbP) ? JSON.parse(fs.readFileSync(dbP, 'utf8')) : {};
        if (db[remetente]) {
          db[remetente].sangue = (db[remetente].sangue || 0) + premio;
          salvarDbRapido(db);
        }
      } catch {}
      return sock.sendMessage(from, {
        text: '⚡ *REFLEXO RELÂMPAGO!*\n\n🏆 @' + remetente.split('@')[0] + ' digitou *' + d.palavra + '* em *' + tempoSeg + 's*!\n🩸 *Prêmio:* *+' + fmtNum(premio) + ' 🩸*',
        mentions: [remetente]
      }, { quoted: msg });
    }
  }

  // 2. *rapido — Inicia desafio de digitação rápida
  if (comando === 'rapido' || comando === 'reflexo') {
    if (!global._filaRap) global._filaRap = [];
    if (!global._filaRap.length) global._filaRap = [...PALAVRAS_RAPIDAS].sort(() => Math.random() - 0.5);
    const palavra = global._filaRap.pop();
    DESAFIOS_RAPIDOS.set(from, { palavra, inicio: Date.now(), expira: Date.now() + 10000 });
    setTimeout(() => { if (DESAFIOS_RAPIDOS.get(from)?.palavra === palavra) { DESAFIOS_RAPIDOS.delete(from); sock.sendMessage(from, { text: '⏰ *TEMPO ESGOTADO (10s)!* Ninguém digitou *' + palavra + '* a tempo.' }).catch(() => {}); } }, 10000);
    return responder('⚡ *DESAFIO DE REFLEXO (⏱️ 10 SEGUNDOS!)*\nQuem digitar primeiro ganha até *1.400 🩸*:\n\n👉 *' + palavra + '*');
  }

  // 3. *meme [texto cima] | [texto baixo] — Gera meme na foto marcada via FFmpeg
  if (comando === 'meme') {
    const quoted = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const isImg = msg?.message?.imageMessage || quoted?.imageMessage;
    const corpo = rawTxt.replace(/^\S+\s*/, '').trim();
    if (!isImg || !corpo) {
      return responder('😂 Envie ou responda a uma *foto* com:\n*' + p + 'meme TEXTO DE CIMA | TEXTO DE BAIXO*');
    }
    await reagir('😂');
    const [cimaRaw, baixoRaw] = corpo.split('|').map(s => (s || '').trim().toUpperCase().replace(/[':\\]/g, '').slice(0, 32));
    const id = Date.now();
    const inImg = path.join('./dados', 'meme_in_' + id + '.jpg');
    const outImg = path.join('./dados', 'meme_out_' + id + '.jpg');

    try {
      const imgMsg = msg?.message?.imageMessage ? msg : { key: msg.key, message: quoted };
      fs.writeFileSync(inImg, await downloadMediaMessage(imgMsg, 'buffer', {}));
      let vf = "scale=600:-2";
      if (cimaRaw) vf += `,drawtext=text='${cimaRaw}':fontcolor=white:fontsize=38:x=(w-text_w)/2:y=22:borderw=3:bordercolor=black`;
      if (baixoRaw) vf += `,drawtext=text='${baixoRaw}':fontcolor=white:fontsize=38:x=(w-text_w)/2:y=h-th-22:borderw=3:bordercolor=black`;

      execFileSync('ffmpeg', ['-y', '-i', inImg, '-vf', vf, outImg], { timeout: 15000 });
      await sock.sendMessage(from, { image: fs.readFileSync(outImg), caption: '😂 *Meme pronto!*' }, { quoted: msg });
      return true;
    } catch {
      return responder('❌ Não consegui gerar o meme agora.');
    } finally {
      try { if (fs.existsSync(inImg)) fs.unlinkSync(inImg); } catch {}
      try { if (fs.existsSync(outImg)) fs.unlinkSync(outImg); } catch {}
    }
  }

  return false;
}

module.exports = { comandoExtrasIneditos, DESAFIOS_RAPIDOS };
