const config = require('../config');
const fs = require('fs');
const { exec } = require('child_process');
const { lerConfig } = require('./sistema');

let indiceTema = 0;
const temas = [
  { hex: '#DC143C', topo: '╭─「 🩸 *ALLIUM* 🩸 」─╮', meio: '├ 🩸', item: '│ •', rodape: '╰─────────────────╯' },
  { hex: '#8A2BE2', topo: '╔═「 💜 *ALLIUM* 💜 」═╗', meio: '╠ 💜', item: '║ ▸', rodape: '╚═════════════════╝' },
  { hex: '#FFD700', topo: '┌─「 👑 *ALLIUM* 👑 」─┐', meio: '├ 👑', item: '│ •', rodape: '└─────────────────┘' },
  { hex: '#00E5FF', topo: '┏━「 ❄️ *ALLIUM* ❄️ 」━┓', meio: '┣ ❄️', item: '┃ ▹', rodape: '┗━━━━━━━━━━━━━━━━━┛' },
  { hex: '#32CD32', topo: '╭─「 🧄 *ALLIUM* 🧄 」─╮', meio: '├ 🧄', item: '│ ✦', rodape: '╰─────────────────╯' },
  { hex: '#FF1493', topo: '╔═「 🦇 *ALLIUM* 🦇 」═╗', meio: '╠ 🦇', item: '║ ◈', rodape: '╚═════════════════╝' }
];

function formatarTempoCompleto(seg) {
  const d = Math.floor(seg / 86400);
  const h = Math.floor((seg % 86400) / 3600);
  const m = Math.floor((seg % 3600) / 60);
  const s = Math.floor(seg % 60);
  return d + 'd ' + h + 'h ' + m + 'm ' + s + 's';
}

async function comandosGeral(sock, msg, comando, args, texto, from, remetente, isDono, isSubdono, nomeUsuario, responder, reagir) {
  const p = config.prefixo;

  if (comando === 'menu' || comando === 'allium') {
    await reagir('🧄');
    const tema = temas[indiceTema % temas.length];
    indiceTema++;

    const cfg = lerConfig();
    const pvStatus = cfg.pv?.[remetente] ? 'Ativado ✅' : 'Desativado ❌';
    const isVip = cfg.vips?.includes(remetente);

    let db = {};
    if (fs.existsSync('./dados/usuarios.json')) db = JSON.parse(fs.readFileSync('./dados/usuarios.json'));
    if (!db[remetente]) db[remetente] = { nome: nomeUsuario, sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', entradaGrupo: Date.now() };
    if (!db[remetente].entradaGrupo) db[remetente].entradaGrupo = Date.now();
    fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2));

    const u = db[remetente];
    const tempoGrupo = formatarTempoCompleto(Math.floor((Date.now() - u.entradaGrupo) / 1000));
    const cargo = isDono ? 'Criador Supremo 👑' : (isSubdono ? 'Subdono 🛡️' : (isVip ? 'VIP 💎' : 'Membro 🧛'));

    const cabecalho = '👤 *Usuário:* ' + nomeUsuario + '\n' +
      '🏷️ *Cargo:* ' + cargo + '\n' +
      '🎖️ *Título:* ' + (u.titulo || 'Recém-Transformado') + '\n' +
      '📩 *Modo ' + p + 'pv:* ' + pvStatus + '\n' +
      '⏳ *Tempo no grupo:* ' + tempoGrupo + '\n' +
      '🗳️ _Use *' + p + 'menu2* (responda 1-5) ou *' + p + 'ajuda* para detalhes!_\n\n';

    const corpo = tema.topo + '\n' +
      tema.meio + ' *FIGURINHAS & ÁUDIO*\n' +
      tema.item + ' *' + p + 's* | *' + p + 'som* | *' + p + 'ea*\n' +
      tema.item + ' *' + p + 'audio* | *' + p + 'vinil*\n' +
      tema.item + ' *' + p + 'cortar* | *' + p + 'transcrever*\n' +
      tema.item + ' *' + p + 'bass* | *' + p + 'nightcore*\n' +
      tema.item + ' *' + p + 'slowed* | *' + p + 'esquilo*\n│\n' +
      tema.meio + ' *IA & VISÃO*\n' +
      tema.item + ' *' + p + 'ia* | *' + p + 'ver* | *' + p + 'lerimg*\n' +
      tema.item + ' *' + p + 'resumir* | *' + p + 'corrigir*\n' +
      tema.item + ' *' + p + 'sinopse* | *' + p + 'historia*\n' +
      tema.item + ' *' + p + 'codigo* | *' + p + 'conselho*\n│\n' +
      tema.meio + ' *MÍDIA & PESQUISAS*\n' +
      tema.item + ' *' + p + 'play* | *' + p + 'play2* | *' + p + 'play3*\n' +
      tema.item + ' *' + p + 'baixar* | *' + p + 'mp3* | *' + p + 'meme*\n' +
      tema.item + ' *' + p + 'tiktok* | *' + p + 'insta* | *' + p + 'letra*\n' +
      tema.item + ' *' + p + 'shazam* | *' + p + 'nome* | *' + p + 'wiki*\n' +
      tema.item + ' *' + p + 'img* | *' + p + 'skin* | *' + p + 'traduzir*\n│\n' +
      tema.meio + ' *JOGO DE SANGUE*\n' +
      tema.item + ' *' + p + 'saldo* | *' + p + 'perfil* | *' + p + 'rank*\n' +
      tema.item + ' *' + p + 'topricos* | *' + p + 'ranknivel*\n' +
      tema.item + ' *' + p + 'diario* | *' + p + 'caçar* | *' + p + 'doar*\n' +
      tema.item + ' *' + p + 'roubar* | *' + p + 'assaltar*\n' +
      tema.item + ' *' + p + 'apostar* | *' + p + 'cassino*\n' +
      tema.item + ' *' + p + 'aviator* | *' + p + 'roletarussa*\n' +
      tema.item + ' *' + p + 'blackjack* | *' + p + 'bau*\n' +
      tema.item + ' *' + p + 'caraoucoroa* | *' + p + 'dadoaposta*\n' +
      tema.item + ' *' + p + 'apostacasada* | *' + p + 'mercado*\n' +
      tema.item + ' *' + p + 'comprar* | *' + p + 'equipar*\n' +
      tema.item + ' *' + p + 'titulos* | *' + p + 'coletardrop*\n' +
      tema.item + ' *' + p + 'cruz* | *' + p + 'curar* | *' + p + 'escudo*\n│\n' +
      tema.meio + ' *JOGOS & EXTRAS*\n' +
      tema.item + ' *' + p + 'velha* | *' + p + 'forca* | *' + p + 'quiz*\n' +
      tema.item + ' *' + p + 'vf* | *' + p + 'akinator* | *' + p + 'ppt*\n' +
      tema.item + ' *' + p + 'qr* | *' + p + 'encurtar* | *' + p + 'senha*\n' +
      tema.item + ' *' + p + 'cep* | *' + p + 'ddd* | *' + p + 'clima*\n' +
      tema.item + ' *' + p + 'cotacao* | *' + p + 'feriados*\n' +
      tema.item + ' *' + p + 'calc* | *' + p + 'idade* | *' + p + 'contar*\n' +
      tema.item + ' *' + p + 'lembrete* | *' + p + 'enquete*\n' +
      tema.item + ' *' + p + 'gado* | *' + p + 'qi* | *' + p + 'sorte*\n' +
      tema.item + ' *' + p + 'verdade* | *' + p + 'desafio*\n' +
      tema.item + ' *' + p + 'morder* | *' + p + 'abracar* | *' + p + 'tapa*\n│\n' +
      tema.meio + ' *STAFF & MENUS*\n' +
      tema.item + ' *' + p + 'atividade* | *' + p + 'sorteio*\n' +
      tema.item + ' *' + p + 'brincadeiras* | *' + p + 'marcar*\n' +
      tema.item + ' *' + p + 'abrir* | *' + p + 'fechar* | *' + p + 'ban*\n' +
      tema.item + ' *' + p + 'mute* | *' + p + 'desmute*\n' +
      tema.item + ' *' + p + 'ativartoken* | *' + p + 'statustoken*\n' +
      tema.item + ' *' + p + 'dono* | *' + p + 'relatorio*\n' +
      tema.item + ' *' + p + 'menu2* | *' + p + 'menuvip* | *' + p + 'menudono*\n' +
      tema.item + ' *' + p + 'ajuda*\n' +
      tema.rodape;

    try {
      const ppUrl = await sock.profilePictureUrl(remetente, 'image');
      const res = await fetch(ppUrl);
      const buf = Buffer.from(await res.arrayBuffer());
      const idTemp = Date.now();
      const rawImg = './dados/pp_raw_' + idTemp + '.jpg';
      const borderedImg = './dados/pp_border_' + idTemp + '.jpg';
      fs.writeFileSync(rawImg, buf);

      const cmdBorda = 'ffmpeg -y -i ' + rawImg + ' -vf "scale=500:500,pad=540:540:20:20:' + tema.hex + ',pad=556:556:8:8:#111111" ' + borderedImg;
      exec(cmdBorda, async (err) => {
        if (fs.existsSync(rawImg)) fs.unlinkSync(rawImg);
        if (!err && fs.existsSync(borderedImg)) {
          await sock.sendMessage(from, { image: fs.readFileSync(borderedImg), caption: cabecalho + corpo }, { quoted: msg });
          fs.unlinkSync(borderedImg);
        } else {
          await sock.sendMessage(from, { image: buf, caption: cabecalho + corpo }, { quoted: msg });
        }
      });
    } catch {
      await responder(cabecalho + corpo);
    }
    return true;
  }

  if (comando === 'ajuda') {
    await reagir('🧄');
    const guia = `🧄 *${config.nomeBot.toUpperCase()} — GUIA COMPLETO DE COMANDOS*

🎬 *1. FIGURINHAS & ESTÚDIO DE ÁUDIO*
• *${p}fig* / *${p}s* | *${p}wikifig <tema>* | *${p}steal Pacote | Autor* — Figurinhas e packs
• *${p}som* / *${p}fs* — Faz figurinha animada com som
• *${p}ea* — Extrai o áudio de um vídeo
• *${p}cortar 2:36 | 2:56* — Recorta trecho de áudio ou vídeo
• *${p}transcrever* — Converte áudio/vídeo falado em texto
• *${p}audio* — 1º responda áudio; 2º responda fig p/ colar som
• *${p}vinil* — Gera vídeo bolinha com disco girando
• *${p}voz [tom] <texto>* — Áudio falado IA | *${p}bass*, *${p}nightcore*, *${p}slowed*, *${p}esquilo*, *${p}robo*, *${p}reverso*

🧠 *2. INTELIGÊNCIA ARTIFICIAL & VISÃO*
• *${p}ia <pergunta>* | *${p}grok <pergunta>* — IA normal ou ácida
• *${p}ver [pergunta]* — Analisa ou resolve exercícios de fotos
• *${p}lerimg* — Extrai todo o texto escrito em uma foto (OCR)
• *${p}resumir* — Resume textos longos em tópicos
• *${p}corrigir* — Corrige ortografia e gramática
• *${p}sinopse <obra>* — Resumo e nota de filmes/animes/séries
• *${p}historia <tema>* — Cria uma história curta
• *${p}codigo <pedido>* — Gera códigos de programação
• *${p}conselho* — Conselho sábio do vampiro ancestral

🎵 *3. MÚSICAS, DOWNLOADS & PESQUISAS*
• *${p}play* / *${p}play2* / *${p}play3* <música> — Baixa áudio ou clipe
• *${p}baixar <link>* / *${p}mp3 <link>* — Baixa vídeo ou áudio de qualquer link
• *${p}tiktok <link>* / *${p}insta <link>* / *${p}story @user* — Vídeos e stories
• *${p}shazam* — Descobre qual música está tocando no áudio
• *${p}meme <som>* — Busca áudios de memes e efeitos sonoros
• *${p}letra <música>* — Busca a letra completa
• *${p}nome <nome>* — Consulta quantos existem no Brasil (IBGE)
• *${p}roblox <user>* (outfit e Robux), *${p}ff <uid>*, *${p}fortnite*, *${p}lol*, *${p}brawl*, *${p}warzone*, *${p}bloodstrike*, *${p}placar*, *${p}wiki*, *${p}img*, *${p}skin*, *${p}traduzir <idioma> <texto>*

🩸 *4. JOGO DE SANGUE, LOJA & APOSTAS*
• *${p}saldo* / *${p}perfil* — Mostra suas gotas de sangue, nível e bolsa
• *${p}rank* / *${p}topricos* / *${p}ranknivel* — Rankings globais e do grupo
• *${p}diario* / *${p}caçar* — Coleta gotas de sangue
• *${p}apostar*, *${p}cassino*, *${p}aviator*, *${p}roletarussa*, *${p}blackjack*, *${p}bau [1-3]*, *${p}caraoucoroa*, *${p}dadoaposta* — Jogos de aposta
• *${p}apostacasada @u <valor>* — Duelo PvP (*${p}aceitar* / *${p}jogo*)
• *${p}roubar @u* / *${p}assaltar @u* — Rouba de 1% a 10% (alto risco)
• *${p}doar @u <valor>* — Transfere sangue para outro jogador
• *${p}mercado* / *${p}comprar* / *${p}equipar* / *${p}titulos* / *${p}bolsa* / *${p}daritem @u* — Loja e itens
• *${p}cruz @u* (+10m) | *${p}crucifixo @u* (+30m) | *${p}curar* | *${p}libertar @u* (Água Benta) | *${p}escudo* | *${p}ritual* | *${p}coletardrop*

🧰 *5. UTILIDADES & DIVERSÃO*
• *${p}qr*, *${p}encurtar*, *${p}senha*, *${p}cpf*, *${p}ip*, *${p}cep*, *${p}ddd*, *${p}clima*, *${p}cotacao*, *${p}feriados*
• *${p}calc*, *${p}idade*, *${p}contar*, *${p}morse*, *${p}binario*, *${p}inverter*, *${p}lembrete*, *${p}enquete*
• *${p}velha @u*, *${p}forca*, *${p}quiz*, *${p}vf*, *${p}akinator*, *${p}duolingo*, *${p}duovoz* (áudio), *${p}duoidiomas*, *${p}duostatus*, *${p}professor [idioma]* / *${p}sairprof*, *${p}brawl #tag*, *${p}fortnite [item]*, *${p}analisarfig*, *${p}clima [cidade]*, *${p}cep [num]*, *${p}qr [texto]*, *${p}cotacao*, *${p}feriados*\n• *${p}mat*, *${p}raiz*, *${p}pct [%] [valor]* — Cálculos matemáticos\n• *${p}gado*, *${p}qi*, *${p}sorte*, *${p}fatos*, *${p}verdade*, *${p}desafio*, *${p}morder*, *${p}abracar*, *${p}tapa*, *${p}ppt*, *${p}dado*, *${p}moeda*, *${p}escolha*, *${p}ship*, *${p}chance*, *${p}cantada*, *${p}piada*, *${p}afk*, *${p}ping*

🛡️ *6. STAFF, TOKENS & SUPORTE*
• *${p}atividade* / *${p}atividadediaria* — Relatório de msgs (Staff)
• *${p}sorteio*, *${p}brincadeiras 1/0*, *${p}bemvindo 1/0*, *${p}marcar*, *${p}abrir*, *${p}fechar*, *${p}ban*, *${p}mute*, *${p}desmute*, *${p}promover*, *${p}rebaixar*
• *${p}ativartoken*, *${p}statustoken*, *${p}criartoken* — Licenças de grupo
• *${p}dono* | *${p}relatorio <bug/sugestão>* | *${p}menuvip* | *${p}menudono*`;
    await responder(guia);
    return true;
  }

  if (comando === 'ping') {
    await reagir('🧄');
    const ini = Date.now();
    const m = await sock.sendMessage(from, { text: '🦇 *Calculando...*' }, { quoted: msg });
    const ms = Date.now() - ini;
    const ram = (process.memoryUsage().rss / 1024 / 1024).toFixed(2);
    await sock.sendMessage(from, { text: '🏓 *PONG!*\n⚡ *Velocidade:* ' + ms + ' ms\n⏱️ *Ativo:* ' + formatarTempoCompleto(process.uptime()) + '\n🧠 *RAM:* ' + ram + ' MB', edit: m.key });
    return true;
  }

  return false;
}

module.exports = { comandosGeral };
