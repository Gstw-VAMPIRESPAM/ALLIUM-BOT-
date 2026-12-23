const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const config = require('../config');

function curlAsync(args, timeout = 12000) {
  return new Promise(resolve => {
    execFile('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', ...args], { timeout }, (err, stdout) => {
      resolve(err ? '' : String(stdout || ''));
    });
  });
}

async function comandoFerramentasPro({ sock, from, remetente, msg, comando, args, responder, reagir }) {
  const p = config.prefixo || '*';
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const resto = rawTxt.replace(/^\S+\s*/, '').trim();

  // 1. *tts [idioma opcional] [texto] — Voz neural gratuita em MP3
  if (comando === 'tts' || comando === 'voz') {
    if (!resto) return responder('🗣️ Use: *' + p + 'tts [texto]* ou *' + p + 'tts en Hello world!*');
    await reagir('🗣️');
    const idiomas = ['pt', 'en', 'es', 'ja', 'fr', 'it', 'de'];
    const primeiro = String(args[0] || '').toLowerCase();
    const lang = idiomas.includes(primeiro) && args[1] ? primeiro : 'pt';
    const fala = idiomas.includes(primeiro) && args[1] ? args.slice(1).join(' ') : resto;

    const proto = 'https:' + '//';
    const urlTts = proto + 'translate.google.' + 'com/translate_tts?ie=UTF-8&client=tw-ob&tl=' + lang + '&q=' + encodeURIComponent(fala.slice(0, 200));
    const tmp = path.join('./dados', 'tts_' + Date.now() + '.mp3');
    try {
      await curlAsync(['-A', 'Mozilla/5.0', urlTts, '-o', tmp]);
      if (fs.existsSync(tmp) && fs.statSync(tmp).size > 500) {
        await sock.sendMessage(from, { audio: fs.readFileSync(tmp), mimetype: 'audio/mpeg', ptt: true }, { quoted: msg });
        return true;
      }
      return responder('❌ Não consegui gerar o áudio agora.');
    } finally {
      try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch {}
    }
  }

  // 2. *gerarsenha [tamanho] — Gerador criptográfico de senhas seguras
  if (comando === 'gerarsenha' || comando === 'senha') {
    const tam = Math.max(8, Math.min(32, parseInt(args[0], 10) || 14));
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
    let senha = '';
    for (let i = 0; i < tam; i++) senha += chars[crypto.randomInt(0, chars.length)];
    return responder('🔐 *Senha Segura Gerada (' + tam + ' caracteres):*\n`' + senha + '`');
  }

  // 3. *dicionario [palavra] — Significado em Português
  if (comando === 'dicionario' || comando === 'significado') {
    const palavra = String(args[0] || '').toLowerCase().trim();
    if (!palavra) return responder('📚 Use: *' + p + 'dicionario [palavra]* (ex: *' + p + 'dicionario efêmero*)');
    await reagir('📚');
    const proto = 'https:' + '//';
    const out = await curlAsync([proto + 'api.dicionario-aberto.' + 'net/word/' + encodeURIComponent(palavra)]);
    try {
      const j = JSON.parse(out);
      const xml = j?.[0]?.xml || '';
      const defs = [...xml.matchAll(/<def>([\s\S]*?)<\/def>/g)].map(m => m[1].replace(/<[^>]+>/g, '').trim()).filter(Boolean).slice(0, 3);
      if (defs.length) {
        return responder('📚 *DICIONÁRIO — ' + palavra.toUpperCase() + '*\n\n' + defs.map((d, i) => '*' + (i + 1) + '.* ' + d).join('\n'));
      }
    } catch {}
    return responder('❌ Não encontrei o verbete *"' + palavra + '"* no dicionário.');
  }

  // 4. *feriados [ano] — Feriados Nacionais do Brasil (BrasilAPI)
  if (comando === 'feriados') {
    const ano = parseInt(args[0], 10) || new Date().getFullYear();
    await reagir('📅');
    const proto = 'https:' + '//';
    const out = await curlAsync([proto + 'brasilapi.com.' + 'br/api/feriados/v1/' + ano]);
    try {
      const lista = JSON.parse(out);
      if (Array.isArray(lista) && lista.length) {
        const linhas = lista.map(f => {
          const [y, m, d] = String(f.date).split('-');
          return '• *' + d + '/' + m + '/' + y + '* — ' + f.name;
        });
        return responder('📅 *FERIADOS NACIONAIS (' + ano + '):*\n\n' + linhas.join('\n'));
      }
    } catch {}
    return responder('❌ Não consegui consultar os feriados de ' + ano + '.');
  }

  // 5. *cronometro [segundos] — Alarme rápido no grupo
  if (comando === 'cronometro' || comando === 'timer') {
    const segs = parseInt(args[0], 10);
    if (!segs || segs < 5 || segs > 600) return responder('⏱️ Use: *' + p + 'cronometro [5 a 600 segundos]*');
    setTimeout(() => {
      sock.sendMessage(from, {
        text: '⏰🔔 *TEMPO ESGOTADO (' + segs + 's)!* @' + remetente.split('@')[0],
        mentions: [remetente]
      }).catch(() => {});
    }, segs * 1000);
    return responder('⏱️ Cronômetro iniciado para *' + segs + ' segundo(s)*! Eu te aviso aqui quando acabar.');
  }

  return false;
}

module.exports = { comandoFerramentasPro };
