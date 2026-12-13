const { perguntarIA } = require('./chaves_ia');
const { execFile } = require('child_process');
const config = require('../config');

const B = String.fromCharCode(47);
const PROTO = 'https:' + B + B;

function curlGet(url) {
  return new Promise((resolve, reject) => {
    execFile('curl', ['-4', '-sL', '--max-time', '12', '-A', 'AlliumBot/2.0', url], { maxBuffer: 5 * 1024 * 1024 }, (err, stdout) => {
      if (err || !stdout) return reject(err || new Error('Vazio'));
      resolve(stdout);
    });
  });
}

async function buscarImagemCommons(termo) {
  const u = PROTO + 'commons.wikimedia.org' + B + 'w' + B + 'api.php?action=query&generator=search&gsrsearch=' + encodeURIComponent(termo + ' filetype:bitmap') + '&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url&format=json';
  const raw = await curlGet(u);
  const pages = Object.values(JSON.parse(raw)?.query?.pages || {});
  const valida = pages.find(p => p.imageinfo?.[0]?.url && !p.imageinfo[0].url.endsWith('.svg'));
  return valida?.imageinfo?.[0]?.url;
}

async function comandosPesquisas(sock, msg, comando, texto, from, responder, reagir) {
  const p = config.prefixo;

  if (comando === 'img' || comando === 'imagem') {
    if (!texto) return responder('🖼️ Digite o que deseja buscar! Ex: *' + p + 'img morcego*');
    await reagir('🖼️');
    try {
      const imgUrl = await buscarImagemCommons(texto.trim());
      if (!imgUrl) throw new Error('Nada');
      await sock.sendMessage(from, { image: { url: imgUrl }, caption: '🖼️ *Resultado para:* ' + texto }, { quoted: msg });
    } catch {
      await reagir('❌');
      await responder('❌ Não encontrei imagem para *' + texto + '*.');
    }
    return true;
  }

  if (comando === 'skin' || comando === 'jogoitem') {
    if (!texto) return responder('🎮 Digite o nome da skin ou item de jogo! Ex: *' + p + 'skin Minecraft Creeper*');
    await reagir('🎮');
    try {
      const u1 = PROTO + 'pt.wikipedia.org' + B + 'w' + B + 'api.php?action=query&list=search&srsearch=' + encodeURIComponent(texto.trim() + ' jogo') + '&format=json&srlimit=1';
      const titulo = JSON.parse(await curlGet(u1))?.query?.search?.[0]?.title;
      const imgUrl = await buscarImagemCommons(texto.trim());

      let resumo = '🎮 *ITEM / SKIN:* ' + texto.toUpperCase();
      if (titulo) {
        const u2 = PROTO + 'pt.wikipedia.org' + B + 'api' + B + 'rest_v1' + B + 'page' + B + 'summary' + B + encodeURIComponent(titulo.replaceAll(' ', '_'));
        const data = JSON.parse(await curlGet(u2));
        if (data.extract) resumo += '\n\n' + data.extract;
      }
      if (imgUrl) {
        await sock.sendMessage(from, { image: { url: imgUrl }, caption: resumo }, { quoted: msg });
      } else {
        await responder(resumo);
      }
    } catch {
      await reagir('❌');
      await responder('❌ Não encontrei informações sobre *' + texto + '*.');
    }
    return true;
  }

  if (comando === 'wiki' || comando === 'wikipedia') {
    if (!texto) return responder('📚 Digite o que deseja pesquisar! Ex: *' + p + 'wiki Vampiro*');
    await reagir('🧄');
    try {
      const u1 = PROTO + 'pt.wikipedia.org' + B + 'w' + B + 'api.php?action=query&list=search&srsearch=' + encodeURIComponent(texto.trim()) + '&format=json&srlimit=1';
      const titulo = JSON.parse(await curlGet(u1))?.query?.search?.[0]?.title;
      if (!titulo) throw new Error('Nada');

      const u2 = PROTO + 'pt.wikipedia.org' + B + 'api' + B + 'rest_v1' + B + 'page' + B + 'summary' + B + encodeURIComponent(titulo.replaceAll(' ', '_'));
      const sumRaw = await curlGet(u2);
      const data = JSON.parse(sumRaw);
      const legenda = '📚 *WIKIPÉDIA — ' + data.title.toUpperCase() + '*\n\n' + (data.extract || 'Sem resumo.');

      if (data.thumbnail?.source) {
        await sock.sendMessage(from, { image: { url: data.thumbnail.source }, caption: legenda }, { quoted: msg });
      } else {
        await responder(legenda);
      }
    } catch {
      await reagir('❌');
      await responder('❌ Não encontrei resultados para *' + texto + '* na Wikipédia.');
    }
    return true;
  }

  if (comando === 'letra' || comando === 'lyrics') {
    if (!texto) return responder('🎵 Digite o nome da música e cantor! Ex: *' + config.prefixo + 'letra M4rkim Imperador*');
    await reagir('🎶');
    const { execFileSync } = require('child_process');
    const proto = 'https:/' + '/';

    // 1. Fonte 1: LRCLIB
    try {
      const u1 = proto + 'lrclib' + '.net/api/search?q=' + encodeURIComponent(texto);
      const out1 = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '8', '-A', 'AlliumBot/1.0', u1], { encoding: 'utf8' });
      const arr1 = JSON.parse(out1 || '[]');
      const hit1 = Array.isArray(arr1) ? arr1.find(x => x.plainLyrics) : null;
      if (hit1) {
        return responder(
          '🎶 *' + (hit1.trackName || texto).toUpperCase() + '*\n' +
          '🎤 *Artista:* ' + (hit1.artistName || 'Desconhecido') + '\n' +
          (hit1.albumName ? ('💿 *Álbum:* ' + hit1.albumName + '\n') : '') + '\n' +
          hit1.plainLyrics.trim()
        );
      }
    } catch {}

    // 2. Fonte 2: Busca no Letras.mus.br (ótimo para Rap Geek / M4rkim / Nacional)
    try {
      const qDdg = 'site:letras.mus.br ' + texto;
      const uDdg = proto + 'html.duckduckgo' + '.com/html/?q=' + encodeURIComponent(qDdg);
      const htmlDdg = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', '-A', 'Mozilla/5.0', uDdg], { encoding: 'utf8' });
      const mUrl = htmlDdg.match(/letras\.mus\.br\/([a-z0-9-]+\/[a-z0-9-]+)\//i);
      if (mUrl && mUrl[1]) {
        const pageUrl = proto + 'www.letras.mus' + '.br/' + mUrl[1] + '/';
        const pageHtml = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', '-A', 'Mozilla/5.0', pageUrl], { encoding: 'utf8' });
        const mLyric = pageHtml.match(/<div class="lyric-original[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
        if (mLyric && mLyric[1]) {
          const limpa = mLyric[1]
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/<\/p>/gi, '\n\n')
            .replace(/<[^>]+>/g, '')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/&amp;/g, '&')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
          if (limpa.length > 80) {
            return responder('🎶 *LETRA ENCONTRADA — ' + texto.toUpperCase() + '*\n\n' + limpa);
          }
        }
      }
    } catch {}

    // 3. Fonte 3: Fallback via Gemini IA para lançamentos recentes / nerdcore
    try {
      const keys = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '').split(',').map(k => k.trim()).filter(Boolean);
      if (keys.length) {
        const k = keys[Math.floor(Math.random() * keys.length)];
        const uGem = proto + 'generativelanguage.googleapis' + '.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + k;
        const bodyGem = JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Escreva a letra completa e fiel da música "' + texto + '" organizada em estrofes, sem comentários extras. Se você não tiver certeza da letra real, responda apenas NAO_SEI.' }] }]
        });
        const tmpG = './dados/ltr_' + Date.now() + '.json';
        require('fs').writeFileSync(tmpG, bodyGem);
        const outG = execFileSync('curl', ['-4', '-s', '-k', '--max-time', '18', '-H', 'Content-Type: application/json', '-X', 'POST', '--data-binary', '@' + tmpG, uGem], { encoding: 'utf8' });
        try { require('fs').unlinkSync(tmpG); } catch {}
        const txtG = JSON.parse(outG || '{}')?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (txtG && !txtG.includes('NAO_SEI') && txtG.length > 80) {
          return responder('🎶 *' + texto.toUpperCase() + '*\n\n' + txtG.trim());
        }
      }
    } catch {}

    await responder('❌ Não encontrei a letra para *' + texto + '*.');
    return true;
  }

  if (comando === 'ia' || comando === 'gemini' || comando === 'perguntar') {
    if (!texto) return responder('🧠 Faça uma pergunta! Ex: *' + p + 'ia qual a origem dos vampiros?*');
    await reagir('🧄');
    try {
      const prompt = 'Responda em português de forma clara, direta e útil em no máximo 3 parágrafos: ' + texto;
      const resp = await perguntarIA(prompt);
      await responder('🧠 *ALLIUM IA*\n\n' + resp);
    } catch {
      await reagir('❌');
      await responder('❌ Não consegui obter resposta da IA agora. Verifique as chaves em *' + p + 'verkeys*.');
    }
    return true;
  }

  return false;
}

module.exports = { comandosPesquisas };
