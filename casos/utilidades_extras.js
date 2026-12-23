const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const config = require('../config');

function curlAsync(args, timeout = 12000) {
  return new Promise(resolve => {
    execFile('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', ...args], { timeout }, (err, stdout) => {
      resolve(err ? '' : String(stdout || ''));
    });
  });
}

async function comandoUtilidadesExtras({ sock, from, msg, comando, args, responder, reagir }) {
  const p = config.prefixo || '*';
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const resto = rawTxt.replace(/^\S+\s*/, '').trim();

  // 1. *qr [texto ou link] — Gera imagem PNG de QR Code na hora
  if (comando === 'qr' || comando === 'qrcode') {
    if (!resto) return responder('📱 Use: *' + p + 'qr [link ou texto]* (ex: *' + p + 'qr https://github.com*)');
    await reagir('📱');
    const proto = 'https:' + '//';
    const urlQr = proto + 'api.qrserver.' + 'com/v1/create-qr-code/?size=512x512&data=' + encodeURIComponent(resto);
    const tmp = path.join('./dados', 'qr_' + Date.now() + '.png');
    try {
      await curlAsync([urlQr, '-o', tmp]);
      if (fs.existsSync(tmp) && fs.statSync(tmp).size > 500) {
        await sock.sendMessage(from, { image: fs.readFileSync(tmp), caption: '📱 *QR Code gerado para:*\n_' + resto.slice(0, 120) + '_' }, { quoted: msg });
        return true;
      }
      return responder('❌ Não consegui gerar o QR Code agora.');
    } finally {
      try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch {}
    }
  }

  // 2. *encurtar [link] — Encurta URLs longas via is.gd / TinyURL
  if (comando === 'encurtar' || comando === 'short') {
    if (!resto || !/^https?:\/\//i.test(resto)) return responder('🔗 Envie um link válido! Ex: *' + p + 'encurtar https://exemplo.com*');
    await reagir('🔗');
    const proto = 'https:' + '//';
    let curto = (await curlAsync([proto + 'is.' + 'gd/create.php?format=simple&url=' + encodeURIComponent(resto)])).trim();
    if (!curto.startsWith('http')) {
      curto = (await curlAsync([proto + 'tinyurl.' + 'com/api-create.php?url=' + encodeURIComponent(resto)])).trim();
    }
    if (curto.startsWith('http')) return responder('🔗 *Link Encurtado:*\n' + curto);
    return responder('❌ Não consegui encurtar esse link agora.');
  }

  // 3. *calc [expressão] — Calculadora rápida
  if (comando === 'calc' || comando === 'calcular') {
    if (!resto) return responder('🧮 Use: *' + p + 'calc (250 * 4) / 2*');
    try {
      const limpa = resto.replace(/x/gi, '*').replace(/÷/g, '/').replace(/,/g, '.');
      if (!/^[0-9+\-*/().%\s^]+$/.test(limpa)) return responder('⚠️ Expressão inválida! Use apenas números e operadores (+, -, *, /, %).');
      const expr = limpa.replace(/\^/g, '**');
      const res = Function('"use strict"; return (' + expr + ')')();
      if (typeof res !== 'number' || !isFinite(res)) return responder('❌ Resultado inválido.');
      return responder('🧮 *Calculadora:*\n`' + resto + '` = *' + res.toLocaleString('pt-BR', { maximumFractionDigits: 6 }) + '*');
    } catch {
      return responder('❌ Não consegui calcular essa expressão.');
    }
  }

  // 4. *traduzir [idioma] [texto] — Tradutor instantâneo gratuito
  if (comando === 'traduzir' || comando === 'tradutor') {
    const lang = String(args[0] || '').toLowerCase();
    const textoTrad = args.slice(1).join(' ').trim();
    if (!lang || !textoTrad) {
      return responder('🌐 Use: *' + p + 'traduzir [idioma] [texto]*\nExemplos: *' + p + 'traduzir en boa noite* | *' + p + 'traduzir es como estás?* | *' + p + 'traduzir pt hello world*');
    }
    await reagir('🌐');
    const proto = 'https:' + '//';
    const urlT = proto + 'translate.googleapis.' + 'com/translate_a/single?client=gtx&sl=auto&tl=' + encodeURIComponent(lang) + '&dt=t&q=' + encodeURIComponent(textoTrad);
    const out = await curlAsync([urlT]);
    try {
      const j = JSON.parse(out);
      const trad = (j?.[0] || []).map(x => x?.[0] || '').join('');
      if (trad) return responder('🌐 *Tradução (' + lang.toUpperCase() + '):*\n' + trad);
    } catch {}
    return responder('❌ Não consegui traduzir agora (verifique a sigla do idioma, ex: `en`, `es`, `pt`, `ja`, `fr`).');
  }

  return false;
}

module.exports = { comandoUtilidadesExtras };
