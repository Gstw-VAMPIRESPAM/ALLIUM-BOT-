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
    const temas = getTemasMenu2(p);

    const textoMenu =
      `╔══════════════════════╗\n` +
      `     🦇 *${nomeBot}* 🦇\n` +
      `╚══════════════════════╝\n\n` +
      `👤 *Usuário:* ${nomeUser}\n` +
      `🏷️ *Título:* _${tituloUser}_\n` +
      `🛡️ *Cargo:* *${cargoUser}*\n` +
      `🩸 *Saldo:* *${saldoUser} 🩸*\n\n` +
      `📌 *ATALHOS & SUPORTE:*\n` +
      `• *${p}allium [dúvida]* _(Assistente IA)_\n` +
      `• *${p}menu2* _(Menu limpo por categoria)_\n` +
      `• *${p}menuvip* 👑 | *${p}menuadm* | *${p}menudono*\n\n` +
      Object.values(temas).map(t => `*${t.titulo}*\n${t.itens}`).join('\n\n');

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
          await sock.sendMessage(from, { image: { url: urlFotoMenu }, caption: '🦇 *' + nomeBot + '* — _' + tituloUser + '_ (' + cargoUser + ')' }, { quoted: msg });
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
