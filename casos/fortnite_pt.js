const { execFileSync } = require('child_process');

function getJson(url) {
  try {
    const out = execFileSync('curl', [
      '-4', '-s', '-L', '-k', '--max-time', '12',
      '-H', 'User-Agent: AlliumBot/1.0 (https://github.com)',
      '-H', 'Accept: application/json',
      url
    ], { encoding: 'utf8' });
    return JSON.parse(out || '{}');
  } catch {
    return null;
  }
}

async function comandoFortnitePt({ sock, from, msg, comando, consulta, responder, reagir }) {
  const cmdsCosmeticos = ['fortnite', 'fn', 'skin', 'traje'];
  const cmdsArmas = ['armafn', 'itemfn', 'lootfn', 'armasfn'];

  if (!cmdsCosmeticos.includes(comando) && !cmdsArmas.includes(comando)) return false;

  const rawMsg = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '';
  const termo = (rawMsg ? rawMsg.replace(/^\S+\s*/, '') : (consulta || '')).trim();
  const proto = 'https:/' + '/';

  // ==========================================================
  // 1. COSMÉTICOS E TRAJES (*skin / *fortnite / *fn)
  // ==========================================================
  if (cmdsCosmeticos.includes(comando)) {
    if (!termo) {
      return responder('🎮 *COSMÉTICOS DO FORTNITE*\nDigite o nome da Skin, Picareta, Mochila ou Gesto:\nEx: *' + '*skin Tixo*, *' + '*skin Cavaleiro Negro* ou *' + '*fortnite Aura*');
    }

    await reagir('⏳');
    const termoLimpo = termo.replace(/^(traje|skin|picareta|mochila|gesto|danca|dança|asa-delta|asa delta)\s+/i, '').trim() || termo;

    const urlExata = proto + 'fortnite-api' + '.com/v2/cosmetics/br/search?language=pt-BR&matchMethod=full&name=' + encodeURIComponent(termoLimpo);
    const resExato = getJson(urlExata + '&searchLanguage=pt-BR') || getJson(urlExata + '&searchLanguage=en');

    const urlAll = proto + 'fortnite-api' + '.com/v2/cosmetics/br/search/all?language=pt-BR&matchMethod=contains&name=' + encodeURIComponent(termoLimpo);
    let resAll = getJson(urlAll + '&searchLanguage=pt-BR');
    if (!resAll?.data || !resAll.data.length) resAll = getJson(urlAll + '&searchLanguage=en');

    const lista = Array.isArray(resAll?.data) ? resAll.data : [];
    if (resExato?.data && !lista.some(x => x.id === resExato.data.id)) lista.unshift(resExato.data);

    if (!lista.length) {
      return responder('❌ Não encontrei nenhum cosmético com o nome *"' + termo + '"* no Fortnite.');
    }

    const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    const alvoNorm = norm(termoLimpo);

    lista.sort((a, b) => {
      const aEx = norm(a.name) === alvoNorm ? 0 : 1;
      const bEx = norm(b.name) === alvoNorm ? 0 : 1;
      if (aEx !== bEx) return aEx - bEx;
      return (a.type?.value === 'outfit' ? 0 : 1) - (b.type?.value === 'outfit' ? 0 : 1);
    });

    const item = lista[0];
    const imgUrl = item.images?.featured || item.images?.icon || item.images?.smallIcon || null;
    const outros = lista.slice(1, 6).map(x => '• ' + x.name + ' (' + (x.type?.displayValue || 'Item') + ')').join('\n');

    const legenda = '🎮 *FORTNITE (COSMÉTICO) — ' + (item.name || termoLimpo).toUpperCase() + '*\n\n' +
      '🏷️ *Tipo:* ' + (item.type?.displayValue || 'Cosmético') + '\n' +
      '💎 *Raridade:* ' + (item.rarity?.displayValue || 'Comum') + '\n\n' +
      '📝 _"' + (item.description || 'Sem descrição') + '"_' +
      (outros ? ('\n\n🔎 *Outros cosméticos parecidos:*\n' + outros) : '');

    if (imgUrl) {
      try {
        await sock.sendMessage(from, { image: { url: imgUrl }, caption: legenda }, { quoted: msg });
        return true;
      } catch {}
    }
    return responder(legenda);
  }

  // ==========================================================
  // 2. ARMAS E UTILITÁRIOS DAS PARTIDAS (*armafn / *itemfn)
  // ==========================================================
  if (!termo) {
    return responder('🔫 *ARMAS E UTILITÁRIOS DO FORTNITE*\nDigite o nome da arma, cura ou item de partida:\nEx: *' + '*armafn Rifle de Assalto*, *' + '*armafn Escopeta* ou *' + '*itemfn Poção de Escudo*');
  }

  await reagir('🔫');

  const wikis = [
    { api: proto + 'fortnite.fandom' + '.com/pt-br/api.php', lang: 'PT-BR' },
    { api: proto + 'fortnite.fandom' + '.com/api.php', lang: 'EN' }
  ];

  for (const wk of wikis) {
    const uBusca = wk.api + '?action=query&list=search&srsearch=' + encodeURIComponent(termo) + '&srlimit=6&format=json&origin=*';
    const rWiki = getJson(uBusca);
    const hits = rWiki?.query?.search || [];

    if (hits.length > 0) {
      const titulo = hits[0].title;
      const uDet = wk.api + '?action=query&titles=' + encodeURIComponent(titulo) + '&prop=pageimages|extracts&exintro=1&explaintext=1&pithumbsize=600&format=json&origin=*';
      const det = getJson(uDet);
      const pageObj = Object.values(det?.query?.pages || {})[0] || {};

      let imgArma = pageObj.thumbnail?.source || null;

      // Se a página PT-BR não tiver miniatura, busca a imagem correspondente na Wiki Global
      if (!imgArma && wk.lang === 'PT-BR') {
        const uEn = proto + 'fortnite.fandom' + '.com/api.php?action=query&generator=search&gsrsearch=' + encodeURIComponent(termo) + '&gsrlimit=1&prop=pageimages&pithumbsize=600&format=json&origin=*';
        const detEn = getJson(uEn);
        const pageEn = Object.values(detEn?.query?.pages || {})[0] || {};
        imgArma = pageEn.thumbnail?.source || null;
      }

      const resumo = (pageObj.extract || hits[0].snippet.replace(/<[^>]+>/g, '') || '').trim();
      const resumoCurto = resumo.length > 350 ? resumo.slice(0, 347) + '...' : resumo;
      const outrosW = hits.slice(1, 6).map(h => '• ' + h.title).join('\n');

      const legendaArma = '🔫 *FORTNITE (ARMA / UTILITÁRIO) — ' + titulo.toUpperCase() + '*\n\n' +
        (resumoCurto ? ('📝 ' + resumoCurto + '\n') : '') +
        (outrosW ? ('\n🔎 *Armas/Itens relacionados:*\n' + outrosW) : '');

      if (imgArma) {
        try {
          await sock.sendMessage(from, { image: { url: imgArma }, caption: legendaArma }, { quoted: msg });
          return true;
        } catch {}
      }
      return responder(legendaArma);
    }
  }

  return responder('❌ Não encontrei nenhuma arma ou utilitário com o nome *"' + termo + '"* no Fortnite.');
}

module.exports = { comandoFortnitePt };
