const { lerDbRapido, salvarDbRapido } = require('./cache_db');
const fs = require('fs');
const config = require('../config');
const { fmtNum, ehDonoOuBot } = require('./parser_apostas');
const { getTemasMenu2 } = require('./menu_temas');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return lerDbRapido(); }
function lerCfg() { return fs.existsSync('./dados/config_bot.json') ? JSON.parse(fs.readFileSync('./dados/config_bot.json')) : {}; }

const MENU2_PEND = new Map();
const AJUDA_PEND = new Map();

function getTemasAjuda(p) {
  return {
    '1': '🩸 *1. ECONOMIA, COFRE & PROGRESSÃO*\n\n' +
      `• *${p}saldo* / *${p}perfil* — Mostra seu sangue, nível, XP, título e sequência.\n` +
      `• *${p}card* — Gera seu cartão visual oficial em PNG com foto, barra de XP e territórios.\n` +
      `• *${p}diario* / *${p}streak* — Oferenda diária (+300 🩸) e bônus por dias seguidos.\n` +
      `• *${p}cacar* / *${p}pescar* — Caçada noturna (escala c/ nível/pets) e pesca abissal (15 criaturas).\n` +
      `• *${p}bau* / *${p}roleta* / *${p}taro* — Baú grátis (4h), Roleta da Fortuna (6h) e Tarô (2h).\n` +
      `• *${p}cofre* / *${p}guardar [val]* / *${p}sacarcofre [val]* — Protege seu sangue contra roubos.\n` +
      `• *${p}investir [val]* / *${p}resgatar* — Rende +12% por hora aplicada no Banco Carmesim.\n` +
      `• *${p}profissao* / *${p}trabalharprof* — Escolha 1 de 4 profissões com bônus e turno a cada 30m.`,
    '2': '🎰 *2. CASSINO, MASMORRA & DUELOS PVP*\n\n' +
      `• *${p}apostar [val/%]* — Dado 1–100: *1–2* Jackpot Ancestral (12x), *3–6* Carmesim (6x), *7–46* Vitória (2x).\n` +
      `• *${p}slots [val/%]* — Caça-níquel 3x3: 👑👑👑 (25x), 💎💎💎 (10x), 🩸/🦇 (4x), dupla (1.35x).\n` +
      `• *${p}rr [val/%] [1-5]* / *${p}rrtudo* — Roleta Russa progressiva: responda *1* (puxar) ou *2* (sacar).\n` +
      `• *${p}masmorra [val]* -> *${p}porta [1-3]* / *${p}sairmasmorra* — 3 salas (até 4x); Lâmina Cruzada salva de armadilha!\n` +
      `• *${p}escolherbau [1-3] [val]* — Escolha 1 de 3 baús para ganhar 2.6x.\n` +
      `• *${p}21 [val]* (*${p}pedir*/*${p}parar*) | *${p}minas [val] [1-5]* (*${p}cavar*/*${p}sacarminas*).\n` +
      `• *${p}casada @u [val]* (*${p}aceitarduelo* -> *${p}rolar*) — Duelo de dados d20.\n` +
      `• *${p}duelomoedas @u [val]* (*${p}aceitarmoedas* -> *${p}d10*) — 3 moedas cada; vença no d10!`,
    '3': '🏰 *3. CLÃS, 10 TERRITÓRIOS & GUERRAS*\n\n' +
      `• *${p}cla* / *${p}cla criar [nome]* / *${p}cla entrar [nome]* — Cria ou entra em um clã.\n` +
      `• *${p}cla doar [val]* / *${p}cla evoluir* / *${p}cla buff* — Evolui a Sede e ativa +20% sorte/lucro.\n` +
      `• *${p}cla salario* / *${p}cla missao* — Resgata dividendo diário e avança missão coletiva (+1.5M).\n` +
      `• *${p}territorios* — Lista os 10 territórios sombrios e suas rendas por hora.\n` +
      `• *${p}dominar [1-10]* -> *${p}rolardominio* — Inicia cerco de 60s; até 3 membros por clã rolam d20!\n` +
      `• *${p}saquearterritorio [1-10]* — Guerrilha com d20 (16+) para roubar 30% da renda acumulada.\n` +
      `• *${p}guerra @lider [val]* -> *${p}aceitarguerra* -> *${p}guerrear* — Batalha de esquadrão com d20!`,
    '4': '⚔️ *4. COMBATE ANIME, BOSSES & ARENA PVP*\n\n' +
      `• *${p}vida* / *${p}senzu* — Mostra HP (1.000), Mana (100) e cura tudo por 100.000 🩸.\n` +
      `• *${p}habilidades [1-18]* / *${p}comprarhab [CÓD]* — Catálogo com +220 técnicas de 18 animes.\n` +
      `• *${p}atacar [CÓD] @u* — Usa sua técnica em outro jogador (0 HP = nocaute 10 min).\n` +
      `• *${p}boss* / *${p}atacarboss [CÓD]* — Enfrente 15 Bosses épicos (Modo Fúria abaixo de 50% HP!).\n` +
      `• *${p}duelopvp @u [val]* -> *${p}aceitarpvp* -> *${p}golpe [CÓD]* — Duelo tático em turnos.\n` +
      `• *${p}torneio [val]* -> *${p}entrartorneio* — Campeonato mata-mata automático entre lutadores.`
  };
}

function getTemasAjudaParte2(p) {
  return {
    '5': '🐾 *5. FAMILIARES (20 PETS) & RELÍQUIAS*\n\n' +
      `• *${p}listapets* — Catálogo dos 20 Familiares, raridades e habilidades passivas.\n` +
      `• *${p}caixapet [comum|epica|lendaria|mitica]* — Abre caixas de pets (repetido devolve 50%).\n` +
      `• *${p}pet* / *${p}equiparpet [nº]* / *${p}evoluirpet [1/2]* — Equipa e evolui até o Nv. 10.\n` +
      `• *${p}coletarpet* / *${p}luacheiapet* / *${p}urubudopix* — Ativa habilidades especiais dos pets.\n` +
      `• *${p}loja* / *${p}comprar [nº]* / *${p}mochila* — Itens fixos, relíquias rotativas (2h) e títulos.\n` +
      `• *${p}meustitulos* / *${p}equipar [nº ou nome]* — Lista 100% dos seus títulos (inclusive únicos/secretos).\n` +
      `• *${p}cruz @u* (10m) | *${p}crucifixo @u* (30m) | *${p}terco @u* (1h) | *${p}espelho* | *${p}tomo* | *${p}libertar @u*`,
    '6': '🎧 *6. MÍDIA, DOWNLOADS & FIGURINHAS*\n\n' +
      `• *${p}play [música]* — Busca no YouTube e deixa escolher *1* (MP3 c/ capa) ou *2* (MP4).\n` +
      `• *${p}spotify [música/link]* — Baixa faixas do Spotify direto em MP3 com capa.\n` +
      `• *${p}tt [link]* / *${p}ig [link]* / *${p}yt [link]* / *${p}story @user* — Baixa vídeos e stories.\n` +
      `• *${p}s* / *${p}som* / *${p}toimg* — Cria figurinha estática, animada com som ou converte em foto.\n` +
      `• *${p}figtexto [texto]* / *${p}meme cima | baixo* — Gera figurinha de texto ou meme na foto.\n` +
      `• *${p}vinil* / *${p}capa* / *${p}cortar 1:10 | 1:40* — Disco girando, capa de MP3 e recorte.\n` +
      `• *${p}bass* / *${p}nightcore* / *${p}slowed* / *${p}esquilo* / *${p}robo* / *${p}reverso* — Efeitos de áudio.`,
    '7': '🎮 *7. JOGOS DE GRUPO, IDIOMAS & IA*\n\n' +
      `• *${p}termo* / *${p}dueto* / *${p}quarteto* / *${p}termoen* — Descubra palavras de 5 letras.\n` +
      `• *${p}quiz* (20s) / *${p}rapido* (10s) / *${p}detetive* (*${p}acusar*) / *${p}anagrama* (*${p}palavra*).\n` +
      `• *${p}stop @u* (ABCDário no PV) / *${p}gartic* (desenho) / *${p}cidadedorme* (*${p}entrarcidade*/*${p}iniciarcidade*).\n` +
      `• *${p}velha* (CPU ou @u) / *${p}forca* / *${p}bomba* (batata quente) / *${p}bandeira* / *${p}quemdisse* / *${p}adivinhar* / *${p}rankjogos*.\n` +
      `• *${p}duolingo [idioma]* / *${p}duovoz [idioma]* — Treine tradução e pronúncia por áudio.\n` +
      `• *${p}casar @u* (*${p}aceitarcasamento*) / *${p}casal* — Casamento vampírico (+15% caça).\n` +
      `• *${p}allium [dúvida]* — Assistente IA que explica qualquer comando do bot.\n` +
      `• *${p}ia* / *${p}ver* (foto) / *${p}lerimg* / *${p}transcrever* (áudio) / *${p}professor [idioma]* (VIP).`,
    '8': '🔎 *8. CONSULTAS, UTILITÁRIOS & STAFF*\n\n' +
      `• *${p}previsao [bairro/cidade]* / *${p}amanha* / *${p}clima5* — Previsão detalhada do tempo.\n` +
      `• *${p}livro [nome]* (PDF completo) | *${p}letra [música]* | *${p}traduzir [idioma]*.\n` +
      `• *${p}brawl [#tag/nome]* / *${p}fortnite [skin]* / *${p}armafn* / *${p}roblox [user]*.\n` +
      `• *${p}enquete Pergunta | Op1 | Op2* / *${p}sorteartime* / *${p}lembrar* / *${p}cronometro*.\n` +
      `• *${p}catbox* (hospeda arquivo) / *${p}compactar* (reduz vídeo) / *${p}qr* / *${p}encurtar*.\n` +
      `• *${p}correio @u [msg]* — Envia mensagem anônima no PV ou grupo.\n` +
      `• *Staff:* *${p}atividade* | *${p}ban* | *${p}mute* | *${p}abrir* | *${p}fechar* | *${p}marcar* | *${p}ativartoken*`
  };
}

function detectarCargo(msg, remetente) {
  if (ehDonoOuBot(msg, remetente)) return '👑 Dono Supremo';
  const cfg = lerCfg();
  const num = String(remetente || '').split('@')[0].split(':')[0].replace(/\D/g, '');
  if (Array.isArray(cfg.subdonos) && cfg.subdonos.some(s => String(s).includes(num))) return '🎖️ Subdono';
  if (Array.isArray(cfg.vips) && cfg.vips.some(v => String(v).includes(num))) return '💎 VIP';
  return '🦇 Membro';
}

async function comandoMenusCompletos({ sock, from, remetente, msg, comando, responder }) {
  const p = config.prefixo || '*';
  const nomeBot = config.nomeBot || 'ALLIUM-BOT';
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const chaveUser = from + '_' + remetente;
  const argNum = rawTxt.replace(/^\S+\s*/, '').replace(/[^0-9]/g, '').trim();

  if (MENU2_PEND.has(chaveUser)) {
    const esc = rawTxt.replace(/^[^0-9]+/, '').trim();
    const temas = getTemasMenu2(p);
    if (temas[esc]) {
      MENU2_PEND.delete(chaveUser);
      return responder(`🦇 *${nomeBot} — ${temas[esc].titulo}*\n\n${temas[esc].itens}\n\n💡 _Dúvida? Pergunte com *${p}allium [dúvida]*_`);
    }
  }

  const todosAjuda = { ...getTemasAjuda(p), ...getTemasAjudaParte2(p) };
  if (AJUDA_PEND.has(chaveUser)) {
    const esc = rawTxt.replace(/^[^0-9]+/, '').trim();
    if (todosAjuda[esc]) {
      AJUDA_PEND.delete(chaveUser);
      return responder(`📖 *GUIA EXPLICADO — ${nomeBot}*\n━━━━━━━━━━━━━━━━━━━━━━\n${todosAjuda[esc]}\n━━━━━━━━━━━━━━━━━━━━━━\n👉 _Digite *${p}ajuda* para ver outros temas._`);
    }
  }

  if (comando === 'ajuda' || comando === 'help') {
    if (argNum && todosAjuda[argNum]) {
      return responder(`📖 *GUIA EXPLICADO — ${nomeBot}*\n━━━━━━━━━━━━━━━━━━━━━━\n${todosAjuda[argNum]}\n━━━━━━━━━━━━━━━━━━━━━━`);
    }
    AJUDA_PEND.set(chaveUser, Date.now());
    return responder(
      `📖 *${nomeBot} — CENTRAL DE AJUDA EXPLICADA*\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `_Escolha um tema abaixo (responda *1* a *8* ou *${p}ajuda [nº]*):_\n\n` +
      `*1* ➔ 🩸 Economia, Cofre & Progressão\n` +
      `*2* ➔ 🎰 Cassino, Masmorra & Duelos PvP\n` +
      `*3* ➔ 🏰 Clãs, 10 Territórios & Guerras\n` +
      `*4* ➔ ⚔️ Combate Anime, Bosses & Arena PvP\n` +
      `*5* ➔ 🐾 Familiares (20 Pets) & Relíquias\n` +
      `*6* ➔ 🎧 Mídia, Downloads & Figurinhas\n` +
      `*7* ➔ 🎮 Jogos de Grupo, Idiomas & IA\n` +
      `*8* ➔ 🔎 Consultas, Utilitários & Staff\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `💡 _Cada tema mostra o que cada comando faz e como usar!_`
    );
  }

  if (comando === 'menu2') {
    MENU2_PEND.set(chaveUser, Date.now());
    return responder(
      `🦇 *${nomeBot} — EXTENSÕES POR CATEGORIA*\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `_Escolha um tema abaixo (responda de *${p}1* a *${p}9*):_\n\n` +
      `*${p}1* ➔ 🩸 Economia, Cofre & Progressão\n` +
      `*${p}2* ➔ 🏰 Clãs, 10 Territórios & Guerras\n` +
      `*${p}3* ➔ 🐾 Familiares (20 Pets Evolutivos)\n` +
      `*${p}4* ➔ ⚔️ Combate, Boss & Habilidades de Anime\n` +
      `*${p}5* ➔ 🎰 Cassino, Loteria & Duelos PvP\n` +
      `*${p}6* ➔ 🛡️ Loja, Mercado Clandestino & Relíquias\n` +
      `*${p}7* ➔ 🎮 Jogos, Casamento & Correio Anônimo\n` +
      `*${p}8* ➔ 🎧 Mídia, Downloads & Utilitários\n` +
      `*${p}9* ➔ 🔎 Consultas, Clima, Livros & IA\n` +
      `━━━━━━━━━━━━━━━━━━━━━━\n` +
      `👉 _Digite *${p}1* até *${p}9* para abrir a categoria!_`
    );
  }

  if (comando === 'menu' || comando === 'comandos') {
    const db = lerDb();
    const u = db[remetente] || {};
    const nomeUser = u.nome || msg?.pushName || 'Vampiro';
    const tituloUser = u.titulo || 'Recém-Transformado';
    const cargoUser = detectarCargo(msg, remetente);
    const saldoUser = fmtNum(u.sangue || 0);

    const textoMenu =
      `╔═══「 🦇 *${nomeBot}* 🦇 」═══╗\n` +
      `║ 👤 *Usuário:* ${nomeUser}\n` +
      `║ 🏷️ *Título:* _${tituloUser}_\n` +
      `║ 🛡️ *Cargo:* ${cargoUser}\n` +
      `║ 🩸 *Saldo:* *${saldoUser} 🩸*\n` +
      `╚════════════════════════╝\n\n` +
      `┏━━「 📌 *GUIAS & MENUS* 」━━┓\n` +
      `┃ • *${p}menu2* _(Categorias RPG, Pets & Cassino)_\n` +
      `┃ • *${p}ajuda* _(Explicação de cada comando)_\n` +
      `┃ • *${p}allium [dúvida]* _(Assistente IA)_\n` +
      `┃ • *${p}menuvip* 👑 | *${p}menusubdono* 🛡️ | *${p}menudono* 🔱\n` +
      `┗━━━━━━━━━━━━━━━━━━━━━━━┛\n\n` +
      `┏━━「 🩸 *RPG, CLÃS & CASSINO* 」━━┓\n` +
      `┃ • *${p}perfil* | *${p}card* | *${p}saldo* | *${p}rank*\n` +
      `┃ • *${p}diario* | *${p}cacar* | *${p}pescar* | *${p}bau*\n` +
      `┃ • *${p}apostar* | *${p}slots* | *${p}rr* | *${p}21* | *${p}minas*\n` +
      `┃ • *${p}masmorra* (*${p}porta*) | *${p}escolherbau*\n` +
      `┃ • *${p}cla* | *${p}territorios* (*1-10*) | *${p}guerra*\n` +
      `┃ • *${p}pet* | *${p}caixapet* | *${p}habilidades* | *${p}boss*\n` +
      `┃ • *${p}loja* | *${p}lojatitulos* | *${p}lojapesca* | *${p}meustitulos*\n` +
      `┗━━━━━━━━━━━━━━━━━━━━━━━━━┛\n\n` +
      `┏━━「 🎧 *MÍDIA & FIGURINHAS* 」━━┓\n` +
      `┃ • *${p}play* | *${p}spotify* | *${p}capa* | *${p}vinil*\n` +
      `┃ • *${p}tt* | *${p}ig* | *${p}yt* | *${p}story* | *${p}ytbusca*\n` +
      `┃ • *${p}s* | *${p}som* | *${p}toimg* | *${p}figtexto* | *${p}meme*\n` +
      `┃ • *${p}bass* | *${p}nightcore* | *${p}slowed* | *${p}cortar*\n` +
      `┗━━━━━━━━━━━━━━━━━━━━━━━━━┛\n\n` +
      `┏━━「 🎮 *JOGOS & UTILITÁRIOS* 」━━┓\n` +
      `┃ • *${p}termo* | *${p}dueto* | *${p}quarteto* | *${p}quiz*\n` +
      `┃ • *${p}stop* | *${p}gartic* | *${p}cidadedorme* | *${p}bomba*\n` +
      `┃ • *${p}velha* | *${p}forca* | *${p}bandeira* | *${p}quemdisse*\n` +
      `┃ • *${p}duolingo* | *${p}duovoz* | *${p}casar* | *${p}correio*\n` +
      `┃ • *${p}previsao* | *${p}livro* | *${p}letra* | *${p}traduzir*\n` +
      `┃ • *${p}brawl* | *${p}fortnite* | *${p}roblox* | *${p}enquete*\n` +
      `┗━━━━━━━━━━━━━━━━━━━━━━━━━┛`;

    if (sock) {
      let urlFotoMenu = null;
      const candidatosFoto = [
        remetente ? remetente.split(':')[0] : '',
        from.endsWith('@g.us') ? from : '',
        sock.user?.id ? sock.user.id.split(':')[0] + '@s.whatsapp.net' : ''
      ].filter(Boolean);

      for (const alvoFoto of candidatosFoto) {
        try {
          const pp = await sock.profilePictureUrl(alvoFoto, 'image');
          if (pp) { urlFotoMenu = pp; break; }
        } catch {}
      }

      if (urlFotoMenu) {
        try {
          await sock.sendMessage(from, { image: { url: urlFotoMenu }, caption: textoMenu }, { quoted: msg });
          return true;
        } catch {}
      }
    }
    return responder(textoMenu);
  }

  if (comando === 'menuvip' || comando === 'vip') {
    return responder(
      `👑 *${nomeBot} — MENU VIP EXCLUSIVO*\n\n` +
      `• *${p}ia* | *${p}gemini* | *${p}perguntar* | *${p}grok*\n` +
      `• *${p}ver* | *${p}analisarimg* | *${p}lerimg* | *${p}legenda*\n` +
      `• *${p}professor [idioma]* | *${p}bonusvip* | *${p}voz*\n` +
      `• *${p}vinil* | *${p}capa* | *${p}bass* | *${p}nightcore* | *${p}slowed*`
    );
  }

  if (comando === 'menuadm' || comando === 'adm') {
    return responder(
      `🛡️ *${nomeBot} — MENU ADMINISTRAÇÃO*\n\n` +
      `• *${p}ban* | *${p}promover* | *${p}rebaixar* | *${p}mute* | *${p}desmute*\n` +
      `• *${p}abrir* | *${p}fechar* | *${p}marcar* | *${p}sorteio*\n` +
      `• *${p}bemvindo 1/0* | *${p}brincadeiras 1/0* | *${p}atividade*`
    );
  }

  if (comando === 'menudono') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Menu exclusivo do Dono!');
    return responder(
      `🔱 *${nomeBot} — PAINEL COMPLETO DO DONO*\n\n` +
      `💰 *ECONOMIA & ESTOQUE:*\n` +
      `• *${p}conceder @u [val]* | *${p}remover @u [val]* | *${p}contas*\n` +
      `• *${p}reabastecer* | *${p}precoitem [item] [val]* | *${p}criarcodigo*\n\n` +
      `🎰 *EVENTOS, LEILÃO & BOSS:*\n` +
      `• *${p}buffsorte [min] [%]* | *${p}buffjackpot [min] [%]*\n` +
      `• *${p}leilao criar [val] [titulo|pet|reliquia]* | *${p}boss invocar*\n\n` +
      `⚙️ *SISTEMA & TOKENS:*\n` +
      `• *${p}rd 1/0* | *${p}join [link]* | *${p}grupos* | *${p}addsubdono @u*\n` +
      `• *${p}subdonos* | *${p}delsubdono @u* | *${p}menusubdono*
• *${p}addvip @u* | *${p}delvip @u* | *${p}listavips* | *${p}verkeys*\n` +
      `• *${p}criartoken* | *${p}listatokens* | *${p}apagartoken*`
    );
  }

  return false;
}

module.exports = { comandoMenusCompletos };
