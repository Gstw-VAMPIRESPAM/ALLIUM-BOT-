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
    if (!texto) return responder('🎶 Digite o nome da música! Ex: *' + p + 'letra Evanescence Bring Me To Life*');
    await reagir('🧄');
    try {
      const uLrc = PROTO + 'lrclib.net' + B + 'api' + B + 'search?q=' + encodeURIComponent(texto.trim());
      const arr = JSON.parse(await curlGet(uLrc));
      if (!Array.isArray(arr) || arr.length === 0) throw new Error('Nada');

      const musica = arr.find(m => m.plainLyrics && m.plainLyrics.trim().length > 20) || arr[0];
      if (!musica || !musica.plainLyrics) throw new Error('Sem letra');

      const cabecalho = '🎶 *' + musica.trackName.toUpperCase() + '*\n' +
        '🎤 *Artista:* ' + musica.artistName + '\n' +
        (musica.albumName ? '💿 *Álbum:* ' + musica.albumName + '\n' : '') +
        '────────────────────\n\n';

      await responder(cabecalho + musica.plainLyrics.trim());
    } catch {
      await reagir('❌');
      await responder('❌ Não encontrei a letra para *' + texto + '*.');
    }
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
