const fs = require('fs');
const config = require('../config');
const { fmtNum, ehDonoOuBot } = require('./parser_apostas');
const { getTemasMenu2 } = require('./menu_temas');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function lerCfg() { return fs.existsSync('./dados/config_bot.json') ? JSON.parse(fs.readFileSync('./dados/config_bot.json')) : {}; }

const MENU2_PEND = new Map();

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
  const chaveM2 = from + '_' + remetente;

  if (MENU2_PEND.has(chaveM2)) {
    const esc = rawTxt.replace(/^[^0-9]+/, '').trim();
    const temas = getTemasMenu2(p);
    if (temas[esc]) {
      MENU2_PEND.delete(chaveM2);
      return responder(`🦇 *${nomeBot} — ${temas[esc].titulo}*\n\n${temas[esc].itens}\n\n💡 _Dúvida? Pergunte com *${p}allium [dúvida]*_`);
    }
  }

  if (comando === 'menu2') {
    const arg = rawTxt.replace(/^\S+\s*/, '').trim().toLowerCase();
    const temas = getTemasMenu2(p);
    if (arg) {
      const achado = Object.values(temas).find(t => t.alias.includes(arg));
      if (achado) return responder(`🦇 *${nomeBot} — ${achado.titulo}*\n\n${achado.itens}`);
    }
    MENU2_PEND.set(chaveM2, Date.now());
    return responder(
      `🦇 *${nomeBot} — MENU POR CATEGORIAS*\n` +
      `_Escolha um tema abaixo (responda de *${p}1* a *${p}9*):_\n\n` +
      `*${p}1* ➔ 🩸 Economia, Cofre & Progressão\n` +
      `*${p}2* ➔ 🏰 Clãs, Territórios & Guerras\n` +
      `*${p}3* ➔ 🐾 Familiares (20 Pets Evolutivos)\n` +
      `*${p}4* ➔ ⚔️ Combate, Boss & Habilidades de Anime\n` +
      `*${p}5* ➔ 🎰 Cassino, Loteria & Duelos PvP\n` +
      `*${p}6* ➔ 🛡️ Loja, Mercado Clandestino & Relíquias\n` +
      `*${p}7* ➔ 🎮 Jogos, Casamento & Correio Anônimo\n` +
      `*${p}8* ➔ 🎧 Mídia, Downloads & Utilitários\n` +
      `*${p}9* ➔ 🔎 Consultas, Clima, Livros & IA\n\n` +
      `👉 _Responda *${p}1* a *${p}9* (ou *${p}menu2 anime*)!_`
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
      `🦇 *${nomeBot}* 🦇\n\n` +
      `👤 *Usuário:* ${nomeUser}\n` +
      `🏷️ *Título:* _${tituloUser}_\n` +
      `🛡️ *Cargo:* *${cargoUser}*\n` +
      `🩸 *Saldo:* *${saldoUser} 🩸*\n\n` +
      `📌 *MENUS & EXTENSÕES:*\n` +
      `• *${p}menu2* _(Brincadeiras, RPG, Clãs, Pets & Cassino)_\n` +
      `• *${p}allium [dúvida]* _(Assistente Inteligente)_\n` +
      `• *${p}menuvip* 👑 | *${p}menuadm* 🛡️ | *${p}menudono* 🔱\n\n` +
      `🎧 *MÍDIA & DOWNLOADS:*\n` +
      `• *${p}play [música]* | *${p}spotify [link/nome]*\n` +
      `• *${p}tt [link]* | *${p}ig [link]* | *${p}yt [link]*\n` +
      `• *${p}capa* | *${p}vinil* | *${p}ytbusca [termo]*\n\n` +
      `🖼️ *FIGURINHAS & UTILIDADES:*\n` +
      `• *${p}s* _(Figurinha)_ | *${p}toimg* _(Figurinha -> Foto)_\n` +
      `• *${p}figtexto* | *${p}meme* | *${p}analisarfig*\n` +
      `• *${p}tts [texto]* _(Voz)_ | *${p}qr [texto]* | *${p}encurtar [link]*\n` +
      `• *${p}traduzir [idioma] [texto]* | *${p}resumir* | *${p}corrigir*\n` +
      `• *${p}calc [conta]* | *${p}cronometro [seg]* | *${p}afk* | *${p}lembrete*\n\n` +
      `🔎 *CONSULTAS, CLIMA & LIVROS:*\n` +
      `• *${p}previsao [cidade]* | *${p}amanha [cidade]* | *${p}clima5 [cidade]*\n` +
      `• *${p}livro [nome]* _(PDF)_ | *${p}letra [música]* | *${p}dicionario [palavra]*\n` +
      `• *${p}brawl [tag]* | *${p}roblox [user]* | *${p}wiki* | *${p}cep* | *${p}cotacao* | *${p}feriados*`;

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
      `• *${p}ia* | *${p}gemini* | *${p}perguntar*\n` +
      `• *${p}ver* | *${p}analisar* | *${p}lerimg* | *${p}ocr*\n` +
      `• *${p}vinil* | *${p}capa* | *${p}bass* | *${p}nightcore* | *${p}slowed*`
    );
  }

  if (comando === 'menuadm' || comando === 'adm') {
    return responder(
      `🛡️ *${nomeBot} — MENU ADMINISTRAÇÃO*\n\n` +
      `• *${p}ban* | *${p}promover* | *${p}rebaixar*\n` +
      `• *${p}abrir* | *${p}fechar* | *${p}marcar* | *${p}hidetag*\n` +
      `• *${p}antilink* | *${p}bemvindo* | *${p}apagar*`
    );
  }

    if (comando === 'menudono') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Menu exclusivo do Dono!');
    return responder(
      `🔱 *${nomeBot} — PAINEL COMPLETO DO DONO*\n\n` +
      `💰 *ECONOMIA & ESTOQUE:*\n` +
      `• *${p}conceder @u [val]* | *${p}remover @u [val]* | *${p}contas*\n` +
      `• *${p}reabastecer* _(Repõe loja 0-10)_ | *${p}precoitem [item] [val]*\n` +
      `• *${p}criarcodigo [val] [usos]* | *${p}dropar* | *${p}drop*\n\n` +
      `🎰 *EVENTOS, LEILÃO & BOSS:*\n` +
      `• *${p}buffsorte [min] [%]* | *${p}buffjackpot [min] [%]*\n` +
      `• *${p}leilao criar [val] [titulo|pet|reliquia]* | *${p}leilao encerrar*\n` +
      `• *${p}boss invocar* | *${p}bolao [evento]* | *${p}encerrarbolao [sim/nao]*\n\n` +
      `⚙️ *SISTEMA, TOKENS & PRIVACIDADE:*\n` +
      `• *${p}rd 1* / *${p}rd 0* _(Visualização única no PV)_\n` +
      `• *${p}join [link]* / *${p}entrar [link]* | *${p}grupos*\n` +
      `• *${p}addsubdono @u* | *${p}addvip @u* | *${p}delvip @u*\n` +
      `• *${p}addkey [key]* | *${p}verkeys* | *${p}testarkeys*\n` +
      `• *${p}gerartoken* | *${p}listatokens* | *${p}apagartoken*\n` +
      `• *${p}meuip* | *${p}brawlkey [token]* | *${p}addbrawl [token]*`
    );
  }

  return false;
}

module.exports = { comandoMenusCompletos };
