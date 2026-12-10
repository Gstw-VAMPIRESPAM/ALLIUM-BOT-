const { execFileSync } = require('child_process');

function getJsonCurl(url) {
  try {
    const out = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', '-A', 'AlliumBot/1.0', url], { encoding: 'utf8' });
    return JSON.parse(out || '{}');
  } catch { return null; }
}

async function comandoPublicosNovos({ sock, from, msg, comando, responder, reagir }) {
  const cmds = ['anime', 'animes', 'pokemon', 'pokedex', 'countdown', 'faltam', 'fato', 'curiosidade'];
  if (!cmds.includes(comando)) return false;

  const rawMsg = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '';
  const arg = (rawMsg ? rawMsg.replace(/^\S+\s*/, '') : '').trim();
  const proto = 'https:/' + '/';

  // 1. *anime [nome] (Jikan / MyAnimeList API gratuita)
  if (comando === 'anime' || comando === 'animes') {
    if (!arg) return responder('🎌 Digite o nome do anime! Ex: *' + '*anime Jujutsu Kaisen*');
    await reagir('🎌');
    const u = proto + 'api.jikan' + '.moe/v4/anime?q=' + encodeURIComponent(arg) + '&limit=1';
    const res = getJsonCurl(u);
    const a = res?.data?.[0];
    if (!a) return responder('❌ Não encontrei o anime *"' + arg + '"*.');

    const img = a.images?.jpg?.large_image_url || a.images?.jpg?.image_url || null;
    const sinopse = (a.synopsis || 'Sem sinopse').slice(0, 320) + (a.synopsis?.length > 320 ? '...' : '');
    const legenda =
      '🎌 *ANIME — ' + (a.title_english || a.title).toUpperCase() + '*\n\n' +
      '⭐ *Nota MAL:* ' + (a.score || 'N/A') + '/10\n' +
      '📺 *Episódios:* ' + (a.episodes || '?') + ' (' + (a.status || '') + ')\n' +
      '🏷️ *Gêneros:* ' + ((a.genres || []).map(g => g.name).join(', ') || 'N/A') + '\n\n' +
      '📝 _' + sinopse + '_';

    if (img) {
      try { await sock.sendMessage(from, { image: { url: img }, caption: legenda }, { quoted: msg }); return true; } catch {}
    }
    return responder(legenda);
  }

  // 2. *pokemon / *pokedex [nome ou numero] (PokéAPI gratuita)
  if (comando === 'pokemon' || comando === 'pokedex') {
    if (!arg) return responder('⚡ Digite o nome ou número do Pokémon! Ex: *' + '*pokemon Pikachu* ou *' + '*pokedex 6*');
    await reagir('⚡');
    const q = arg.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-');
    const p = getJsonCurl(proto + 'pokeapi' + '.co/api/v2/pokemon/' + encodeURIComponent(q));
    if (!p || !p.name) return responder('❌ Pokémon *"' + arg + '"* não encontrado!');

    const tipos = (p.types || []).map(t => t.type.name.toUpperCase()).join(' / ');
    const habs = (p.abilities || []).map(h => h.ability.name).join(', ');
    const hp = p.stats?.find(s => s.stat.name === 'hp')?.base_stat || '?';
    const atk = p.stats?.find(s => s.stat.name === 'attack')?.base_stat || '?';
    const def = p.stats?.find(s => s.stat.name === 'defense')?.base_stat || '?';
    const spd = p.stats?.find(s => s.stat.name === 'speed')?.base_stat || '?';
    const sprite = p.sprites?.other?.['official-artwork']?.front_default || p.sprites?.front_default || null;

    const legenda =
      '⚡ *POKÉDEX #' + p.id + ' — ' + p.name.toUpperCase() + '*\n\n' +
      '🏷️ *Tipo:* ' + tipos + '\n' +
      '✨ *Habilidades:* ' + habs + '\n' +
      '📊 *Status Base:* HP ' + hp + ' | ATK ' + atk + ' | DEF ' + def + ' | SPD ' + spd + '\n' +
      '⚖️ *Peso:* ' + (p.weight / 10) + ' kg | *Altura:* ' + (p.height / 10) + ' m';

    if (sprite) {
      try { await sock.sendMessage(from, { image: { url: sprite }, caption: legenda }, { quoted: msg }); return true; } catch {}
    }
    return responder(legenda);
  }

  // 3. *countdown / *faltam [DD/MM/AAAA]
  if (comando === 'countdown' || comando === 'faltam') {
    const m = arg.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/);
    if (!m) return responder('⏳ Use: *' + '*faltam 25/12* ou *' + '*countdown 01/01/2027*');
    const dia = parseInt(m[1], 10);
    const mes = parseInt(m[2], 10) - 1;
    const hoje = new Date();
    let ano = m[3] ? parseInt(m[3], 10) : hoje.getFullYear();
    let alvo = new Date(ano, mes, dia);
    if (!m[3] && alvo < hoje) alvo = new Date(ano + 1, mes, dia);
    const diffDias = Math.ceil((alvo - hoje) / (1000 * 60 * 60 * 24));
    if (diffDias === 0) return responder('🎉 *É HOJE!* (' + arg + ')');
    if (diffDias < 0) return responder('📅 Essa data já passou há *' + Math.abs(diffDias) + ' dia(s)*.');
    return responder('⏳ Faltam *' + diffDias + ' dia(s)* para *' + dia.toString().padStart(2, '0') + '/' + (mes + 1).toString().padStart(2, '0') + '/' + alvo.getFullYear() + '*!');
  }

  // 4. *fato / *curiosidade
  if (comando === 'fato' || comando === 'curiosidade') {
    const fatos = [
      '🐙 Polvos têm três corações, nove cérebros e sangue azul.',
      '🍯 O mel natural nunca estraga — potes de mel com mais de 3.000 anos encontrados no Egito ainda eram comestíveis.',
      '⚡ Um raio é cerca de 5 vezes mais quente que a superfície do Sol.',
      '🦈 Tubarões existem na Terra há mais tempo do que as árvores e os anéis de Saturno.',
      '🧠 O cérebro humano gera energia elétrica suficiente para acender uma lâmpada LED pequena.',
      '🪐 Em Vênus, um dia dura mais tempo do que um ano inteiro do próprio planeta.'
    ];
    return responder('💡 *VOCÊ SABIA?*\n\n' + fatos[Math.floor(Math.random() * fatos.length)]);
  }

  return false;
}

module.exports = { comandoPublicosNovos };
