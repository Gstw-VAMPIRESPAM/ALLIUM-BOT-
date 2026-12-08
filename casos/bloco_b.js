const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const webp = require('node-webpmux');
const crypto = require('crypto');
const { exec, execFile } = require('child_process');
const fs = require('fs');
const config = require('../config');
const { perguntarIA } = require('./chaves_ia');

async function comandosBlocoB(sock, msg, comando, args, texto, from, responder, reagir) {
  const p = config.prefixo;

  // 1. *roblox [username] — Perfil + Itens Equipados + Custos em Robux
  if (comando === 'roblox' || comando === 'rbx') {
    const user = (args[0] || '').replace(/^@/, '').trim();
    if (!user) return responder('🟥 Digite o username do Roblox! Ex: *' + p + 'roblox Builderman*');

    await reagir('⏳');
    const B = String.fromCharCode(47);
    const P = 'https:' + B + B;
    const curlJson = (url) => new Promise((resolve, reject) => {
      execFile('curl', ['--http1.1', '-sL', '--max-time', '12', '-A', 'Mozilla/5.0', url], (err, out) => {
        if (err || !out) return reject(err || new Error('Vazio'));
        try { resolve(JSON.parse(out)); } catch (e) { reject(e); }
      });
    });

    const buscarComFallback = async (sub, path) => {
      try {
        const d1 = await curlJson(P + sub + '.roblox.com' + path);
        if (d1 && !d1.errors) return d1;
      } catch {}
      return await curlJson(P + sub + '.roproxy.com' + path);
    };

    try {
      const uData = await buscarComFallback('users', B + 'v1' + B + 'users' + B + 'search?keyword=' + encodeURIComponent(user) + '&limit=10');
      const base = (uData?.data || []).find(x => x.name.toLowerCase() === user.toLowerCase()) || uData?.data?.[0];
      if (!base) return responder('❌ Jogador *' + user + '* não encontrado no Roblox.');

      const uid = base.id;
      const [det, av, thumb] = await Promise.all([
        buscarComFallback('users', B + 'v1' + B + 'users' + B + uid),
        buscarComFallback('avatar', B + 'v1' + B + 'users' + B + uid + B + 'avatar').catch(() => ({ assets: [] })),
        buscarComFallback('thumbnails', B + 'v1' + B + 'users' + B + 'avatar?userIds=' + uid + '&size=420x420&format=Png&isCircular=false').catch(() => ({}))
      ]);

      const avatarUrl = thumb?.data?.[0]?.imageUrl;
      const anims = ['ClimbAnimation','FallAnimation','IdleAnimation','JumpAnimation','RunAnimation','SwimAnimation','WalkAnimation','MoodAnimation'];
      const listaAssets = (av?.assets || []).filter(a => !anims.includes(a.assetType?.name));
      let itensTxt = '';
      let totalRobux = 0;

      if (listaAssets.length > 0) {
        const itemsPayload = listaAssets.map(a => ({ itemType: 'Asset', id: a.id }));
        let catData = [];
        for (const dom of ['roproxy.com', 'roblox.com']) {
          try {
            const r = await fetch('https:' + B + B + 'catalog.' + dom + B + 'v1' + B + 'catalog' + B + 'items' + B + 'details', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
              body: JSON.stringify({ items: itemsPayload })
            });
            if (r.ok) {
              const j = await r.json();
              if (j && Array.isArray(j.data)) { catData = j.data; break; }
            }
          } catch {}
        }

        const catMap = {};
        for (const item of catData) catMap[item.id] = item;

        const bundlesContados = new Set();
        const partesCorpo = ['Head','Torso','RightArm','LeftArm','RightLeg','LeftLeg','DynamicHead'];

        for (const a of listaAssets) {
          const info = catMap[a.id];
          const tipo = a.assetType?.name || 'Item';
          let preco = 0;
          let nomeExibir = info?.name || a.name;
          let labelExtra = '';

          if (info) {
            if (typeof info.price === 'number' && info.price > 0) {
              preco = info.price;
            } else if (typeof info.lowestResalePrice === 'number' && info.lowestResalePrice > 0) {
              preco = info.lowestResalePrice;
              labelExtra = ' (Revenda)';
            } else if (typeof info.lowestPrice === 'number' && info.lowestPrice > 0) {
              preco = info.lowestPrice;
            }
          }

          if (preco === 0 && partesCorpo.includes(tipo)) {
            let bRes = null;
            for (const dom of ['roproxy.com', 'roblox.com']) {
              try {
                const rb = await fetch('https:' + B + B + 'catalog.' + dom + B + 'v1' + B + 'assets' + B + a.id + B + 'bundles', {
                  headers: { 'User-Agent': 'Mozilla/5.0' }
                });
                if (rb.ok) {
                  const jb = await rb.json();
                  if (jb && Array.isArray(jb.data) && jb.data.length > 0) { bRes = jb.data[0]; break; }
                }
              } catch {}
            }
            if (bRes) {
              if (bundlesContados.has(bRes.id)) continue;
              bundlesContados.add(bRes.id);
              nomeExibir = bRes.name + ' (Pacote)';
              const bPreco = bRes.product?.priceInRobux || bRes.price || 0;
              if (bPreco > 0) {
                preco = bPreco;
              } else {
                const ecoB = await buscarComFallback('economy', B + 'v2' + B + 'assets' + B + a.id + B + 'details').catch(() => null);
                if (ecoB?.PriceInRobux > 0) preco = ecoB.PriceInRobux;
              }
            }
          }

          if (preco === 0 && !partesCorpo.includes(tipo)) {
            const eco = await buscarComFallback('economy', B + 'v2' + B + 'assets' + B + a.id + B + 'details').catch(() => null);
            if (eco && typeof eco.PriceInRobux === 'number' && eco.PriceInRobux > 0) {
              preco = eco.PriceInRobux;
            }
          }

          totalRobux += preco;
          const tagPreco = preco > 0 ? preco.toLocaleString('pt-BR') + ' R$' + labelExtra : 'Grátis / Off-sale';
          itensTxt += '• [' + tipo + '] ' + nomeExibir + ' — *' + tagPreco + '*\n';
        }
      }

      const criado = det.created ? new Date(det.created).toLocaleDateString('pt-BR') : 'N/A';
      const legenda = '🟥 *PERFIL ROBLOX — ' + (det.displayName || base.displayName) + '*\n\n' +
        '👤 *User:* @' + (det.name || base.name) + ' (ID: `' + uid + '`)\n' +
        '📅 *Criado em:* ' + criado + '\n' +
        '🚫 *Banido:* ' + (det.isBanned ? 'Sim' : 'Não') + '\n' +
        '💰 *Valor estimado do outfit:* *' + totalRobux.toLocaleString('pt-BR') + ' Robux*\n\n' +
        '🎒 *Itens equipados:*\n' + (itensTxt || '_Nenhum item visível_');

      if (avatarUrl) {
        await sock.sendMessage(from, { image: { url: avatarUrl }, caption: legenda }, { quoted: msg });
      } else {
        await responder(legenda);
      }
      return true;
    } catch {
      return responder('❌ Não consegui acessar o perfil de *' + user + '* no Roblox agora.');
    }
  }

  // 2. *steal [Pacote | Autor] — Renomeia dados da figurinha
  if (comando === 'steal' || comando === 'roubarfig' || comando === 'figinfo') {
    const q = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const stk = q?.stickerMessage;
    if (!stk) return responder('🏷️ Responda a uma *figurinha*! Ex: *' + p + 'steal Meu Pack | Allium*');

    await reagir('🏷️');
    try {
      const partes = (texto || '').split('|').map(s => s.trim());
      const pack = partes[0] || config.nomeBot;
      const author = partes[1] || config.nomeDono;

      const buf = await downloadMediaMessage({ message: q }, 'buffer', {});
      const img = new webp.Image();
      await img.load(buf);
      const json = {
        'sticker-pack-id': crypto.randomBytes(8).toString('hex'),
        'sticker-pack-name': pack,
        'sticker-pack-publisher': author,
        'emojis': ['🦇']
      };
      const exifAttr = Buffer.from([0x49,0x49,0x2A,0x00,0x08,0x00,0x00,0x00,0x01,0x00,0x41,0x57,0x07,0x00,0x00,0x00,0x00,0x00,0x16,0x00,0x00,0x00]);
      const jsonBuff = Buffer.from(JSON.stringify(json), 'utf-8');
      const exif = Buffer.concat([exifAttr, jsonBuff]);
      exif.writeUIntLE(jsonBuff.length, 14, 4);
      img.exif = exif;
      await sock.sendMessage(from, { sticker: await img.save(null) }, { quoted: msg });
      return true;
    } catch {
      return responder('❌ Não consegui editar os dados dessa figurinha.');
    }
  }
  // 3. *voz [tom] [texto] — Áudio falado com vozes variadas
  if (comando === 'voz' || comando === 'tts' || comando === 'falarvoz') {
    const tons = ['feminina', 'masculina', 'grave', 'aguda', 'robo'];
    const primeiro = (args[0] || '').toLowerCase();
    const temTom = tons.includes(primeiro);
    const tom = temTom ? primeiro : 'feminina';
    const frase = (temTom ? args.slice(1).join(' ') : texto).trim();

    if (!frase) {
      return responder('🗣️ Use: *' + p + 'voz [feminina/masculina/grave/aguda/robo] texto*\nEx: *' + p + 'voz grave Olá mortais*');
    }

    await reagir('🗣️');
    const id = Date.now();
    const mp3F = './dados/tts_' + id + '.mp3';
    const oggF = './dados/tts_' + id + '.ogg';

    try {
      const urlTts = 'https://google.com' + encodeURIComponent(frase.slice(0, 220));
      const res = await fetch(urlTts, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const arrBuf = await res.arrayBuffer();
      fs.writeFileSync(mp3F, Buffer.from(arrBuf));

      const filtros = {
        feminina: 'anull',
        masculina: 'asetrate=24000*0.84,aresample=24000,atempo=1.15',
        grave: 'asetrate=24000*0.72,aresample=24000,atempo=1.25',
        aguda: 'asetrate=24000*1.28,aresample=24000,atempo=0.85',
        robo: 'afftfilt=real=\'hypot(re,im)*sin(0)\':imag=\'hypot(re,im)*cos(0)\':win_size=512:overlap=0.75'
      };

      await new Promise((resolve, reject) => {
        exec('ffmpeg -y -i ' + mp3F + ' -af "' + filtros[tom] + '" -c:a libopus -b:a 64k ' + oggF, (err) => err ? reject(err) : resolve());
      });

      await sock.sendMessage(from, { audio: fs.readFileSync(oggF), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg });
    } catch {
      await responder('❌ Não consegui gerar o áudio agora.');
    } finally {
      if (fs.existsSync(mp3F)) fs.unlinkSync(mp3F);
      if (fs.existsSync(oggF)) fs.unlinkSync(oggF);
    }
    return true;
  }

  // 4. *grok [pergunta] — IA sarcástica e direta
  if (comando === 'grok') {
    if (!texto) return responder('🤖 Mande a pergunta! Ex: *' + p + 'grok por que o céu é azul?*');
    await reagir('🤖');
    try {
      const prompt = 'Aja no estilo Grok: responda em português com humor ácido, sarcasmo inteligente, sem frescura e direto ao ponto em no máximo 2 parágrafos: ' + texto;
      const resp = await perguntarIA(prompt);
      return responder('🤖 *GROK MODE:*\n\n' + resp);
    } catch {
      return responder('❌ O Grok foi tomar um café, tente já!');
    }
  }

  // 5. *placar [esporte/time] — Placares e jogos do dia
  if (comando === 'placar' || comando === 'jogos' || comando === 'futebol') {
    await reagir('⚽');
    const alvo = texto || 'principais campeonatos de futebol, basquete e vôlei hoje';
    try {
      const hoje = new Date().toLocaleDateString('pt-BR');
      const prompt = 'Data de hoje: ' + hoje + '. Liste de forma organizada com emojis os placares recentes ou próximos jogos importantes sobre: ' + alvo + '. Seja objetivo e claro.';
      const resp = await perguntarIA(prompt);
      return responder('🏆 *PLACAR & AGENDA ESPORTIVA*\n\n' + resp);
    } catch {
      return responder('❌ Erro ao consultar placares agora.');
    }
  }


  // 6. *ff [UID] — Consulta perfil do Free Fire
  if (comando === 'ff' || comando === 'freefire') {
    const uid = (args[0] || '').replace(/[^0-9]/g, '');
    if (!uid || uid.length < 5) return responder('🔥 Digite o UID do Free Fire! Ex: *' + p + 'ff 123456789*');
    await reagir('⏳');
    const B = String.fromCharCode(47);
    try {
      const res = await fetch('https:' + B + B + 'https://garena.com' + B + 'api' + B + 'antihack' + B + 'check_banned?lang=pt&uid=' + uid, {
        headers: { 'User-Agent': 'Mozilla/5.0', 'x-requested-with': 'B6FksShzIgjfrYImLpTsadjS86sddhFH' }
      });
      const d = await res.json();
      const banido = d?.data?.is_banned === 1 ? '🚫 *Conta Banida*' : '✅ *Conta Limpa (Sem Ban)*';
      return responder('🔥 *FREE FIRE — UID ' + uid + '*\n\n🛡️ *Status:* ' + banido + '\n👉 Para buscar skins ou armas do FF, use *' + p + 'skin Free Fire [item]*');
    } catch {
      return responder('❌ Não consegui consultar esse UID do Free Fire agora.');
    }
  }

  // 7. *fortnite, *lol, *brawl, *warzone, *bloodstrike, *valorant — Dados, Builds & Meta sem links
  if (['fortnite', 'lol', 'brawl', 'brawlstars', 'warzone', 'bloodstrike', 'valorant'].includes(comando)) {
    const consulta = texto.trim();
    const nomes = {
      fortnite: 'Fortnite', lol: 'League of Legends', brawl: 'Brawl Stars',
      brawlstars: 'Brawl Stars', warzone: 'Call of Duty: Warzone',
      bloodstrike: 'Blood Strike', valorant: 'Valorant'
    };
    const jogo = nomes[comando];

    // Se for *brawl e passou uma #TAG de jogador, puxa os dados da conta!
    if ((comando === 'brawl' || comando === 'brawlstars') && consulta) {
      await reagir('⏳');
      const tagLimpa = consulta.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0');

      if (consulta.startsWith('#') || /^[0289PYLQGRJCUV]{4,12}$/.test(tagLimpa)) {
        const apiKey = (process.env.BRAWL_API_KEY || '').trim();
        if (!apiKey) return responder('⚠️ *BRAWL_API_KEY* não encontrada no .env!');

        const { execFileSync } = require('child_process');
        const urlOficial = 'https://brawlstars.com' + tagLimpa;
        let pData = null;
        let erroApi = '';

        try {
          const out = execFileSync('curl', [
            '-s', '-k', '--max-time', '10',
            '-H', 'Authorization: Bearer ' + apiKey,
            '-H', 'Accept: application/json',
            urlOficial
          ], { encoding: 'utf8' });

          let j = {};
          try { j = JSON.parse(out); } catch {}
          if (j && j.name) pData = j;
          else erroApi = (j.reason || j.message || out.slice(0, 80) || 'Resposta vazia');
        } catch (e) {
          erroApi = (e.stderr ? e.stderr.toString().slice(0, 80) : e.message);
        }

        if (pData && pData.name) {
          const listaB = Array.isArray(pData.brawlers) ? pData.brawlers : Object.values(pData.brawlers || {});
          const topB = listaB.sort((a, b) => (b.trophies || 0) - (a.trophies || 0)).slice(0, 5)
            .map(b => '• ' + b.name + ' (*' + (b.trophies || 0) + ' 🏆* | Poder ' + (b.power || '?') + ')').join('\n');
          const iconeUrl = pData.icon?.id ? 'https://brawlify.com' + pData.icon.id + '.png' : null;
          const textoPerfil = '⭐ *BRAWL STARS — ' + pData.name + '* (`#' + tagLimpa + '`)\n\n' +
            '🏆 *Troféus:* *' + (pData.trophies || 0).toLocaleString('pt-BR') + '* (Recorde: ' + (pData.highestTrophies || 0).toLocaleString('pt-BR') + ')\n' +
            '🎖️ *Nível XP:* ' + (pData.expLevel || 1) + '\n' +
            '🛡️ *Clube:* ' + (pData.club?.name || 'Sem clube') + '\n' +
            '📊 *Brawlers:* ' + listaB.length + '\n' +
            '⚔️ *Vitórias 3v3:* ' + (pData['3vs3Victories'] || 0) + ' | *Solo:* ' + (pData.soloVictories || 0) + ' | *Duo:* ' + (pData.duoVictories || 0) + '\n\n' +
            '🔥 *Top 5 Brawlers:*\n' + (topB || '_Nenhum registrado_');
          if (iconeUrl) {
            try { await sock.sendMessage(from, { image: { url: iconeUrl }, caption: textoPerfil }, { quoted: msg }); return true; } catch {}
          }
          return responder(textoPerfil);
        }

        if (erroApi.includes('invalidIp') || erroApi.includes('accessDenied')) {
          return responder('⚠️ *IP não autorizado na Supercell!*\nAtualize sua chave em https://brawlstars.com com seu IPv4 atual.');
        }
        return responder('❌ Erro ao buscar *#' + tagLimpa + '*: `' + erroApi + '`');
      }

      try {
        const res = await fetch('https://brawlify.com');
        const data = await res.json();
        const b = (data?.list || []).find(x => x.name.toLowerCase().includes(consulta.toLowerCase()));
        if (b) {
          const legenda = '⭐ *BRAWL STARS — ' + b.name.toUpperCase() + '*\n\n🏷️ *Classe:* ' + (b.class?.name || 'N/A') + '\n💎 *Raridade:* ' + (b.rarity?.name || 'N/A');
          if (b.imageUrl) { await sock.sendMessage(from, { image: { url: b.imageUrl }, caption: legenda }, { quoted: msg }); return true; }
          return responder(legenda);
        }
      } catch {}
    }

    if (!consulta) {
      return responder(
        '🎮 *CONSULTA DE JOGO — ' + jogo.toUpperCase() + '*\n' +
        'Digite o nome de um personagem, arma, build ou dúvida!\n\n' +
        '👉 Exemplos:\n' +
        '• *' + p + 'brawl Spike* (mostra foto, classe, poderes e acessórios!)\n' +
        '• *' + p + 'lol Yasuo build*\n' +
        '• *' + p + 'warzone melhor loadout*\n' +
        '• *' + p + 'bloodstrike Ethan*\n' +
        '• *' + p + 'fortnite armas meta*'
      );
    }

    await reagir('⏳');
    try {
      const prompt = 'Você é um especialista gamer em ' + jogo + '. Responda em português de forma direta, organizada com emojis e sem mandar nenhum link externo sobre: ' + consulta;
      const resp = await perguntarIA(prompt);
      return responder('🎮 *' + jogo.toUpperCase() + ' — ' + consulta.toUpperCase() + '*\n\n' + resp);
    } catch {
      return responder('❌ Erro ao consultar informações de *' + jogo + '* agora.');
    }
  }

  return false;
}module.exports = { comandosBlocoB };
