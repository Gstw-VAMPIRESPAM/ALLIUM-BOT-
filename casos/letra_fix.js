const { execFileSync } = require('child_process');
const yts = require('yt-search');

async function comandoLetraFix({ msg, comando, texto, responder, reagir }) {
  if (!['letra', 'letras', 'lyrics'].includes(comando)) return false;

  const rawMsg = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '';
  const query = (rawMsg ? rawMsg.replace(/^\S+\s*/, '') : (texto || '')).trim();
  if (!query) {
    return responder('🎤 Digite o nome da música e cantor!\nEx: *' + '*letra Linkin Park Numb*');
  }

  await reagir('🎤');
  const proto = 'https:' + '//';

  try {
    // 1. Busca no LRCLIB (API aberta super rápida com letras sincronizadas/completas em PT e EN!)
    const uLrc = proto + 'lrclib' + '.net/api/search?q=' + encodeURIComponent(query);
    const outLrc = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', '-A', 'AlliumBot/1.0', uLrc], { encoding: 'utf8' });
    const lista = JSON.parse(outLrc || '[]');
    const achado = Array.isArray(lista) ? lista.find(x => x.plainLyrics) : null;

    if (achado && achado.plainLyrics) {
      const letraLimpa = achado.plainLyrics.trim();
      return responder(
        '🎤 *' + (achado.trackName || query).toUpperCase() + '*\n' +
        '👤 *Artista:* ' + (achado.artistName || 'Desconhecido') + '\n\n' +
        letraLimpa.slice(0, 3800)
      );
    }

    // 2. Fallback: Lyrics.ovh separando Artista - Música
    const partes = query.split(/\s*-\s*/);
    if (partes.length >= 2) {
      const uOvh = proto + 'api.lyrics' + '.ovh/v1/' + encodeURIComponent(partes[0]) + '/' + encodeURIComponent(partes[1]);
      const outOvh = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', uOvh], { encoding: 'utf8' });
      const jOvh = JSON.parse(outOvh || '{}');
      if (jOvh.lyrics) {
        return responder('🎤 *' + query.toUpperCase() + '*\n\n' + jOvh.lyrics.trim().slice(0, 3800));
      }
    }
  } catch {}

  return responder('❌ Não encontrei a letra de *"' + query + '"*. Tente colocar *Artista - Nome da Música*!');
}

module.exports = { comandoLetraFix };
