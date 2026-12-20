const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const config = require('../config');
const { textoBlocoAjuda } = require('./ajuda_blocos');

let _idxAlliumKey = 0;

async function comandoAlliumHelper({ msg, comando, responder, reagir }) {
  if (!['allium', 'alliumbot', 'suporte'].includes(comando)) return false;

  const p = config.prefixo || '*';
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const pergunta = rawTxt.replace(/^\S+\s*/, '').trim();

  if (!pergunta) {
    return responder('🦇 *ASSISTENTE ALLIUM*\nPergunte qualquer dúvida sobre o bot ou seus comandos!\nEx: *' + p + 'allium como funciona o comando apostar?*');
  }

  await reagir('🦇');
  const keys = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || process.env.API_KEY || '')
    .split(',').map(k => k.trim()).filter(Boolean);

  const manual = [1, 2, 3, 4].map(n => textoBlocoAjuda(n, p)).join('\n\n');
  const prompt =
    'Você é o assistente oficial do Allium Bot no WhatsApp. O prefixo atual do bot é "' + p + '". ' +
    'Baseie-se exclusivamente no manual de comandos abaixo para responder a dúvida do usuário de forma clara, curta e com exemplos práticos usando o prefixo "' + p + '".\n\n' +
    'MANUAL DO BOT:\n' + manual + '\n\n' +
    'DÚVIDA DO USUÁRIO: ' + pergunta;

  if (!keys.length) {
    return responder('📖 Consulte o guia rápido digitando *' + p + 'ajuda* e escolhendo de *1 a 4*!');
  }

  const proto = 'https:' + '//';
  const tmp = path.join('./dados', 'allium_q_' + Date.now() + '.json');
  fs.writeFileSync(tmp, JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] }));

  try {
    for (let i = 0; i < keys.length; i++) {
      const key = keys[(_idxAlliumKey + i) % keys.length];
      const url = proto + 'generativelanguage.googleapis.' + 'com/v1beta/models/gemini-2.5-flash:generateContent?key=' + key;
      try {
        const out = execFileSync('curl', ['-4', '-s', '-k', '--max-time', '15', '-H', 'Content-Type: application/json', '-X', 'POST', '--data-binary', '@' + tmp, url], { encoding: 'utf8' });
        const j = JSON.parse(out || '{}');
        const resp = j?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (resp) {
          _idxAlliumKey = (_idxAlliumKey + i + 1) % keys.length;
          return responder('🦇 *ALLIUM RESPONDE:*\n\n' + resp.trim());
        }
      } catch {}
    }
    return responder('📖 Não consegui consultar a IA agora, mas você pode ver o tutorial completo digitando *' + p + 'ajuda*!');
  } finally {
    try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch {}
  }
}

module.exports = { comandoAlliumHelper };
