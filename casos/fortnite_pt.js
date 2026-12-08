const { execFileSync } = require('child_process');

function getJson(url) {
  try {
    const out = execFileSync('curl', [
      '-4', '-s', '-L', '-k', '--max-time', '12',
      '-H', 'User-Agent: Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
      url
    ], { encoding: 'utf8' });
    return JSON.parse(out || '{}');
  } catch {
    return null;
  }
}

async function comandoFortnitePt({ sock, from, msg, comando, consulta, responder, reagir }) {
  if (comando !== 'fortnite' && comando !== 'fn' && comando !== 'skin') return false;

  const rawMsg = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '';
  const termo = (rawMsg ? rawMsg.replace(/^\S+\s*/, '') : (consulta || '')).trim();

  if (!termo) {
    return responder(
      '🎮 *FORTNITE — ARMAS, SKINS E ITENS (PT-BR)*\n\n' +
      'Digite o nome de qualquer arma ou cosmético:\n' +
      '• *' + '*fortnite Rifle de Assalto do Guarda*\n' +
      '• *' + '*fortnite Espingarda*\n' +
      '• *' + '*fortnite Cavaleiro Negro*'
    );
  }

  await reagir('⏳');
  const proto = 'https:/' + '/';

  // 1. Busca primeiro em COSMÉTICOS (Skins, Picaretas, Gestos, Mochilas) em PT-BR e EN
  const baseCos = proto + 'fortnite-api' + '.com/v2/cosmetics/br/search/all?language=pt-BR&matchMethod=contains&name=' + encodeURIComponent(termo);
  let resCos = getJson(baseCos + '&searchLanguage=pt-BR');
  if (!resCos?.data || !resCos.data.length) resCos = getJson(baseCos + '&searchLanguage=en');

  const listaCos = Array.isArray(resCos?.data) ? resCos.data : [];
  if (listaCos.length > 0) {
    const item = listaCos[0];
    const imgUrl = item.images?.featured || item.images?.icon || item.images?.smallIcon || null;
    const outros = listaCos.slice(1, 6).map(x => '• ' + x.name + ' (' + (x.type?.displayValue || 'Item') + ')').join('\n');
    const legenda = '🎮 *FORTNITE — ' + (item.name || termo).toUpperCase() + '*\n\n' +
      '🏷️ *Tipo:* ' + (item.type?.displayValue || 'Cosmético') + '\n' +
      '💎 *Raridade:* ' + (item.rarity?.displayValue || 'Comum') + '\n\n' +
      '📝 _"' + (item.description || 'Sem descrição') + '"_' +
      (outros ? ('\n\n🔎 *Outros resultados:*\n' + outros) : '');

    if (imgUrl) {
      try {
        await sock.sendMessage(from, { image: { url: imgUrl }, caption: legenda }, { quoted: msg });
        return true;
      } catch {}
    }
    return responder(legenda);
  }

  // 2. Busca em ARMAS E ITENS DO BATTLE ROYALE via Fortnite Wiki PT-BR (MediaWiki API gratuita)
  const wikiHost = proto + 'fortnite.fandom' + '.com/pt-br/api.php';
  const uBuscaWiki = wikiHost + '?action=query&list=search&srsearch=' + encodeURIComponent(termo) + '&srlimit=6&format=json';
  const resWiki = getJson(uBuscaWiki);
  const hits = resWiki?.query?.search || [];

  if (hits.length > 0) {
    const tituloExato = hits[0].title;
    const uDetalhes = wikiHost + '?action=query&titles=' + encodeURIComponent(tituloExato) + '&prop=pageimages|extracts&exintro=1&explaintext=1&pithumbsize=500&format=json';
    const detRes = getJson(uDetalhes);
    const pages = detRes?.query?.pages || {};
    const pageObj = Object.values(pages)[0] || {};

    const resumoBruto = (pageObj.extract || hits[0].snippet.replace(/<[^>]+>/g, '') || '').trim();
    const resumoCurto = resumoBruto.length > 320 ? resumoBruto.slice(0, 317) + '...' : resumoBruto;
    const imgArma = pageObj.thumbnail?.source || null;
    const outrosW = hits.slice(1, 6).map(h => '• ' + h.title).join('\n');

    const legendaArma = '🔫 *FORTNITE — ' + tituloExato.toUpperCase() + '*\n\n' +
      (resumoCurto ? ('📝 ' + resumoCurto + '\n') : '') +
      (outrosW ? ('\n🔎 *Resultados relacionados:*\n' + outrosW) : '');

    if (imgArma) {
      try {
        await sock.sendMessage(from, { image: { url: imgArma }, caption: legendaArma }, { quoted: msg });
        return true;
      } catch {}
    }
    return responder(legendaArma);
  }

  return responder('❌ Não encontrei nenhuma arma, skin ou item com o nome *"' + termo + '"* no Fortnite.');
}

module.exports = { comandoFortnitePt };
