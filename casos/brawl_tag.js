const { execFileSync } = require('child_process');

async function comandoBrawlTag({ sock, from, msg, comando, consulta, responder, reagir, isDono }) {
  if (comando === 'addbrawl' || comando === 'setbrawl') {
    const rawMsg = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '';
    const tkBruto = rawMsg ? rawMsg.replace(/^\S+\s+/, '').trim() : (consulta || '').trim();
    const tk = tkBruto.replace(/^["']|["']$/g, '').replace(/\s+/g, '');
    if (!tk || !tk.startsWith('eyJ')) {
      return responder('⚠️ Cole o token JWT exato (começando com *eyJ...*) logo após *' + '*addbrawl*!');
    }
    const fs = require('fs');
    let envAtual = '';
    try { envAtual = fs.readFileSync('.env', 'utf8'); } catch {}
    const linhas = envAtual.split(/\r?\n/).filter(l => l && !l.startsWith('BRAWL_API_KEY='));
    linhas.push('BRAWL_API_KEY=' + tk);
    fs.writeFileSync('.env', linhas.join('\n') + '\n');
    process.env.BRAWL_API_KEY = tk;
    return responder('✅ *Token salvo com maiúsculas/minúsculas originais!* (' + tk.length + ' caracteres)\nAgora mande: *' + '*brawl 8CP90PR89*');
  }

  const tagLimpa = consulta.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0');
  if (!consulta.startsWith('#') && !/^(?=.*[PYLQGRJCUV])[0289PYLQGRJCUV]{4,12}$/.test(tagLimpa)) return false;

  await reagir('⏳');
  const apiKey = (process.env.BRAWL_API_KEY || '').trim();
  if (!apiKey) return responder('⚠️ *BRAWL_API_KEY* não encontrada no .env!');

  const proto = 'https:/' + '/';
  const host = 'api.' + 'brawlstars' + '.com';
  const rota = '/v1/' + 'players/%23';
  const urlFinal = proto + host + rota + tagLimpa;

  try {
    const out = execFileSync('curl', [
      '-4', '-s', '-k', '--max-time', '10',
      '-H', 'Authorization: Bearer ' + apiKey,
      '-H', 'Accept: application/json',
      urlFinal
    ], { encoding: 'utf8' });

    const pData = JSON.parse(out || '{}');
    if (pData && pData.name) {
      const listaB = Array.isArray(pData.brawlers) ? pData.brawlers : Object.values(pData.brawlers || {});
      const topB = listaB.sort((a, b) => (b.trophies || 0) - (a.trophies || 0)).slice(0, 5)
        .map(b => '• ' + b.name + ' (*' + (b.trophies || 0) + ' 🏆* | Poder ' + (b.power || '?') + ')').join('\n');
      const iconeUrl = pData.icon?.id ? ('https:/' + '/cdn.' + 'brawlify' + '.com/profile-icons/regular/' + pData.icon.id + '.png') : null;

      const textoPerfil = '⭐ *BRAWL STARS — ' + pData.name + '* (`#' + tagLimpa + '`)\n\n' +
        '🏆 *Troféus:* *' + (pData.trophies || 0).toLocaleString('pt-BR') + '* (Recorde: ' + (pData.highestTrophies || 0).toLocaleString('pt-BR') + ')\n' +
        '🎖️ *Nível XP:* ' + (pData.expLevel || 1) + '\n' +
        '🛡️ *Clube:* ' + (pData.club?.name || 'Sem clube') + '\n' +
        '📊 *Brawlers:* ' + listaB.length + '\n' +
        '⚔️ *Vitórias 3v3:* ' + (pData['3vs3Victories'] || 0) + ' | *Solo:* ' + (pData.soloVictories || 0) + ' | *Duo:* ' + (pData.duoVictories || 0) + '\n\n' +
        '🔥 *Top 5 Brawlers:*\n' + (topB || '_Nenhum registrado_');

      if (iconeUrl) {
        try {
          await sock.sendMessage(from, { image: { url: iconeUrl }, caption: textoPerfil }, { quoted: msg });
          return true;
        } catch {}
      }
      return responder(textoPerfil);
    }

    return responder('❌ Erro da Supercell: `' + (pData.reason || 'Desconhecido') + '` -> `' + (pData.message || '') + '`');
  } catch (e) {
    return responder('❌ Falha ao conectar na Supercell.');
  }
}

module.exports = { comandoBrawlTag };
