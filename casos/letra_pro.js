const { execFileSync } = require('child_process');

function traduzirTextoGoogle(texto, tl = 'pt') {
  const proto = 'https:' + '//';
  const blocos = texto.match(/[\s\S]{1,1400}(?:\n|$)/g) || [texto];
  const saida = [];
  for (const bl of blocos) {
    const u = proto + 'translate.googleapis.' + 'com/translate_a/single?client=gtx&sl=auto&tl=' + encodeURIComponent(tl) + '&dt=t&q=' + encodeURIComponent(bl);
    const out = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '12', u], { encoding: 'utf8' });
    const j = JSON.parse(out || '[]');
    if (Array.isArray(j[0])) {
      saida.push(j[0].map(p => p[0] || '').join(''));
    }
  }
  return saida.join('').trim();
}

async function comandoLetraPro({ msg, comando, texto, responder, reagir }) {
  const rawMsg = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '';
  const arg = (rawMsg ? rawMsg.replace(/^\S+\s*/, '') : (texto || '')).trim();
  const quoted = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const textoCitado = quoted?.conversation || quoted?.extendedTextMessage?.text || quoted?.imageMessage?.caption || '';

  // 1. *traduzir / *traducao / *traduzirletra (corrige bug de URL e traduz letras citadas!)
  if (['traduzir', 'traducao', 'tradução', 'traduzirletra', 'traduzirmusica'].includes(comando)) {
    const partes = arg.split(/\s+/).filter(Boolean);
    const mapaLang = { br: 'pt', pt: 'pt', portugues: 'pt', en: 'en', ingles: 'en', es: 'es', espanhol: 'es', de: 'de', alemao: 'de', fr: 'fr', frances: 'fr', ja: 'ja', japones: 'ja' };
    let tl = 'pt';
    let conteudo = arg;

    if (partes[0] && mapaLang[partes[0].toLowerCase()]) {
      tl = mapaLang[partes[0].toLowerCase()];
      conteudo = partes.slice(1).join(' ').trim();
    }

    // Se respondeu a uma letra enviada pelo bot (ou qualquer texto citado)
    if (!conteudo && textoCitado) {
      conteudo = textoCitado;
    } else if (comando === 'traduzirletra' || comando === 'traduzirmusica') {
      // Busca a letra primeiro e já traduz!
      if (!conteudo) return responder('🌐 Use: *' + '*traduzirletra pt payphone* ou responda à letra com *' + '*traduzir pt*!');
      await reagir('🌐');
      try {
        const letraOrig = execFileSync('python3', ['motor-coelho/raspar_letras.py', conteudo], { encoding: 'utf8', timeout: 25000 }).trim();
        if (letraOrig) {
          const trad = traduzirTextoGoogle(letraOrig, tl);
          return responder('🌐 *LETRA TRADUZIDA (' + tl.toUpperCase() + '):*\n\n' + trad.slice(0, 3900));
        }
      } catch {}
    }

    if (!conteudo) {
      return responder('🌐 Use: *' + '*traduzir pt I am at a payphone* ou responda à mensagem da letra com *' + '*traduzir pt*!');
    }

    await reagir('🌐');
    try {
      const trad = traduzirTextoGoogle(conteudo, tl);
      if (trad) return responder('🌐 *TRADUÇÃO (' + tl.toUpperCase() + '):*\n\n' + trad.slice(0, 3900));
    } catch {}
    return responder('❌ Não consegui traduzir agora.');
  }

  // 2. *letra / *lyrics — Usa o scraper Python BeautifulSoup no Letras.mus.br + fallback LRCLIB
  if (comando !== 'letra' && comando !== 'lyrics') return false;
  if (!arg) return responder('🎵 Digite o nome da música! Ex: *' + '*letra M4rkim Imperador*');

  await reagir('🎶');
  try {
    const resPy = execFileSync('python3', ['motor-coelho/raspar_letras.py', arg], { encoding: 'utf8', timeout: 25000 }).trim();
    if (resPy && resPy.length > 60) {
      return responder(resPy.slice(0, 3950));
    }
  } catch {}

  try {
    const proto = 'https:' + '//';
    const u1 = proto + 'lrclib.' + 'net/api/search?q=' + encodeURIComponent(arg);
    const arr1 = JSON.parse(execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', '-A', 'AlliumBot/1.0', u1], { encoding: 'utf8' }) || '[]');
    const hit1 = Array.isArray(arr1) ? arr1.find(x => x.plainLyrics) : null;
    if (hit1) {
      return responder('🎶 *' + (hit1.trackName || arg).toUpperCase() + '*\n🎤 *Artista:* ' + (hit1.artistName || '') + '\n\n' + hit1.plainLyrics.trim());
    }
  } catch {}

  return responder('❌ Não encontrei a letra para *' + arg + '*.');
}

module.exports = { comandoLetraPro };
