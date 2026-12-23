const fs = require('fs');
const config = require('../config');
const { fmtNum, parseValorAposta, ehDonoOuBot } = require('./parser_apostas');
const { FAMILIARES_POOL } = require('./familiares_dados');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb, 'utf8')) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

const TITULOS_LEILAO = [
  'Soberano das Sombras 👑',
  'Arquiteto do Eclipse 🌑',
  'Monarca Carmesim 🩸',
  'Herdeiro de Drácula 🧛',
  'Imperador da Meia-Noite 🌌',
  'Senhor do Abismo 👁️',
  'Devorador de Almas 💀',
  'Portador do Cálice Eterno 🏆',
  'Lorde da Lua de Sangue 🌕',
  'O Imortal de Las Noches 🏰',
  'Sombra Suprema 🗡️',
  'Rei do Submundo 🔱',
  'Arauto do Apocalipse 🔥',
  'Colecionador de Relíquias 🏺',
  'Lenda Viva da Noite 🦇'
];

const LEILOES_ATIVOS = new Map();

function escolherPremioLeilao(db, tipoArg, textoCustom) {
  const tipo = String(tipoArg || '').toLowerCase();

  if (tipo === 'pet' || tipo === 'familiar') {
    const raros = FAMILIARES_POOL.filter(f => !f.raridade.includes('Comum'));
    const esc = raros[Math.floor(Math.random() * raros.length)];
    return {
      categoria: 'pet',
      nome: '🐾 Familiar Exclusivo: ' + esc.nome + ' [' + esc.raridade + ']',
      petObj: { ...esc, nivel: 1 }
    };
  }

  if (tipo === 'reliquia' || tipo === 'reliquias' || tipo === 'itens') {
    return {
      categoria: 'reliquia',
      nome: '🏺 Pacote Lendário (3x Coroa 👑 + 5x Bíblia 📕 + 5x Candelabro 🕯️)'
    };
  }

  if (textoCustom) {
    return { categoria: 'titulo', nome: textoCustom, tituloStr: textoCustom };
  }

  const jaUsados = new Set();
  for (const u of Object.values(db || {})) {
    if (u?.titulo) jaUsados.add(u.titulo);
    if (Array.isArray(u?.titulosObtidos)) u.titulosObtidos.forEach(t => jaUsados.add(t));
  }
  const livres = TITULOS_LEILAO.filter(t => !jaUsados.has(t));
  const pool = livres.length ? livres : TITULOS_LEILAO;
  const escT = pool[Math.floor(Math.random() * pool.length)];
  return { categoria: 'titulo', nome: '🏷️ Título Único: ' + escT, tituloStr: escT };
}

async function finalizarLeilao(sock, from) {
  const l = LEILOES_ATIVOS.get(from);
  if (!l) return;
  LEILOES_ATIVOS.delete(from);
  if (l.timer) clearTimeout(l.timer);

  if (!l.maiorLicitante) {
    return sock.sendMessage(from, { text: '🔨 *LEILÃO ENCERRADO!* Ninguém deu lance por *' + l.premio.nome + '*.' }).catch(() => {});
  }

  const db = lerDb();
  const win = db[l.maiorLicitante];
  if (!win || (win.sangue || 0) < l.lanceAtual) {
    return sock.sendMessage(from, { text: '❌ *LEILÃO CANCELADO!* O vencedor não tinha saldo suficiente no encerramento.' }).catch(() => {});
  }

  win.sangue -= l.lanceAtual;
  if (l.premio.categoria === 'titulo') {
    if (!Array.isArray(win.titulosObtidos)) win.titulosObtidos = [];
    if (!win.titulosObtidos.includes(l.premio.tituloStr)) win.titulosObtidos.push(l.premio.tituloStr);
    win.titulo = l.premio.tituloStr;
  } else if (l.premio.categoria === 'pet') {
    if (!Array.isArray(win.petsGuardados)) win.petsGuardados = [];
    win.petsGuardados.push(l.premio.petObj);
  } else if (l.premio.categoria === 'reliquia') {
    win.coroas = Math.min(5, (win.coroas || 0) + 3);
    win.biblias = (win.biblias || 0) + 5;
    win.candelabros = (win.candelabros || 0) + 5;
  }
  salvarDb(db);

  return sock.sendMessage(from, {
    text:
      '🔨 *VENDIDO!! LEILÃO ENCERRADO!*\n\n' +
      '🎁 *Prêmio:* *' + l.premio.nome + '*\n' +
      '👑 *Vencedor:* @' + l.maiorLicitante.split('@')[0] + '\n' +
      '💰 *Lance Final:* *' + fmtNum(l.lanceAtual) + ' 🩸*',
    mentions: [l.maiorLicitante]
  }).catch(() => {});
}

async function comandoInvestLeilao({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo;

  // 1. INVESTIR / RESGATAR (+12% por hora)
  if (comando === 'investir' || comando === 'resgatar') {
    const db = lerDb();
    if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');
    const u = db[remetente];

    if (comando === 'investir') {
      const val = parseValorAposta(args[0], u.sangue || 0);
      if (!val || val < 100 || val > (u.sangue || 0)) {
        const atual = u.investido || 0;
        const hrs = u.investidoEm ? ((Date.now() - u.investidoEm) / 3600000).toFixed(1) : '0.0';
        return responder('🏦 *BANCO CARMESIM (+12%/hora)*\n💰 *Aplicado:* *' + fmtNum(atual) + ' 🩸* (' + hrs + 'h)\n👉 Use: *' + p + 'investir [valor/%]* ou *' + p + 'resgatar*');
      }
      u.sangue -= val;
      u.investido = (u.investido || 0) + val;
      if (!u.investidoEm) u.investidoEm = Date.now();
      salvarDb(db);
      return responder('🏦 Aplicou *' + fmtNum(val) + ' 🩸* no Banco Carmesim (+12% por hora)!\n💰 *Total aplicado:* *' + fmtNum(u.investido) + ' 🩸*');
    }

    if (!u.investido || u.investido <= 0) return responder('ℹ️ Você não possui sangue investido no momento.');
    const horas = Math.min(48, Math.max(0, (Date.now() - (u.investidoEm || Date.now())) / 3600000));
    const lucro = Math.floor(u.investido * 0.12 * horas);
    const total = u.investido + lucro;
    u.sangue = (u.sangue || 0) + total;
    u.investido = 0;
    u.investidoEm = 0;
    salvarDb(db);
    return responder('💰 *RESGATE CONCLUÍDO!*\n📈 *Rendimento (' + horas.toFixed(1) + 'h):* *+' + fmtNum(lucro) + ' 🩸*\n🩸 *Total recebido:* *+' + fmtNum(total) + ' 🩸*');
  }

  // 2. LEILÃO & LANCE
  if (comando === 'leilao' || comando === 'lance') {
    const db = lerDb();
    if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    const sub = String(args[0] || '').toLowerCase();

    if (comando === 'leilao' && sub === 'criar') {
      if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Apenas o Dono pode abrir leilões!');
      if (LEILOES_ATIVOS.has(from)) return responder('⚠️ Já existe um leilão rodando neste grupo! Use *' + p + 'leilao encerrar* se quiser fechar.');

      const lanceIni = parseValorAposta(args[1], 1e24) || 10000;
      const tipoOuTitulo = args.slice(2).join(' ').trim();
      const ehCategoria = ['titulo', 'pet', 'familiar', 'reliquia', 'reliquias', 'itens'].includes(tipoOuTitulo.toLowerCase());
      const premio = escolherPremioLeilao(db, ehCategoria ? tipoOuTitulo : '', ehCategoria ? '' : tipoOuTitulo);

      const duracaoMs = 90000; // 1 min 30s (com anti-snipe de +15s nos lances finais!)
      const lObj = {
        premio,
        lanceAtual: lanceIni,
        maiorLicitante: null,
        expiraEm: Date.now() + duracaoMs,
        timer: setTimeout(() => finalizarLeilao(sock, from), duracaoMs)
      };
      LEILOES_ATIVOS.set(from, lObj);

      return responder(
        '🔨 *LEILÃO OFICIAL ABERTO!*\n\n' +
        '🎁 *Prêmio:* *' + premio.nome + '*\n' +
        '💰 *Lance Inicial:* *' + fmtNum(lanceIni) + ' 🩸*\n' +
        '⏱️ *Tempo:* 1 min 30s _(Anti-snipe +15s ativo)_\n\n' +
        '👉 Dê seu lance com: *' + p + 'lance [valor ou %]*'
      );
    }

    if (comando === 'leilao' && sub === 'encerrar') {
      if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Apenas o Dono pode encerrar manualmente!');
      if (!LEILOES_ATIVOS.has(from)) return responder('ℹ️ Nenhum leilão ativo.');
      return await finalizarLeilao(sock, from);
    }

    const l = LEILOES_ATIVOS.get(from);
    if (comando === 'leilao' && !sub) {
      if (!l) {
        return responder(
          '🔨 *Nenhum leilão ativo no momento.*\n\n' +
          '🔱 *Opções do Dono para abrir:*\n' +
          '• *' + p + 'leilao criar [valor]* _(Título único inédito)_\n' +
          '• *' + p + 'leilao criar [valor] pet* _(Familiar raro/mítico)_\n' +
          '• *' + p + 'leilao criar [valor] reliquia* _(Pacote de relíquias)_\n' +
          '• *' + p + 'leilao criar [valor] Nome Custom*'
        );
      }
      const segs = Math.max(1, Math.ceil((l.expiraEm - Date.now()) / 1000));
      return responder(
        '🔨 *LEILÃO EM ANDAMENTO*\n\n' +
        '🎁 *Prêmio:* *' + l.premio.nome + '*\n' +
        '💰 *Lance Atual:* *' + fmtNum(l.lanceAtual) + ' 🩸*\n' +
        '👑 *Liderando:* ' + (l.maiorLicitante ? '@' + l.maiorLicitante.split('@')[0] : '_Ninguém ainda_') + '\n' +
        '⏱️ *Restam:* *' + segs + 's*\n\n' +
        '👉 Cubra com: *' + p + 'lance [valor]*'
      );
    }

    if (comando === 'lance' || (comando === 'leilao' && sub === 'lance')) {
      if (!l) return responder('ℹ️ Nenhum leilão ativo neste grupo.');
      const valStr = comando === 'lance' ? args[0] : args[1];
      const u = db[remetente];
      const lance = parseValorAposta(valStr, u.sangue || 0);
      if (!lance || lance <= l.lanceAtual) {
        return responder('⚠️ Seu lance precisa ser maior que *' + fmtNum(l.lanceAtual) + ' 🩸*!');
      }
      if ((u.sangue || 0) < lance) {
        return responder('🩸 Você não tem *' + fmtNum(lance) + ' 🩸* na carteira!');
      }

      l.lanceAtual = lance;
      l.maiorLicitante = remetente;

      // Anti-snipe: se faltar menos de 15s, prorroga +15s!
      let extraSnipe = '';
      if (l.expiraEm - Date.now() < 15000) {
        clearTimeout(l.timer);
        l.expiraEm = Date.now() + 15000;
        l.timer = setTimeout(() => finalizarLeilao(sock, from), 15000);
        extraSnipe = '\n⚡ *Anti-Snipe:* +15s adicionados!';
      }

      const segs = Math.max(1, Math.ceil((l.expiraEm - Date.now()) / 1000));
      return sock.sendMessage(from, {
        text:
          '🔥 *NOVO LANCE NO LEILÃO!*\n' +
          '👑 @' + remetente.split('@')[0] + ' cobriu com *' + fmtNum(lance) + ' 🩸*!\n' +
          '🎁 *Item:* ' + l.premio.nome + ' | ⏱️ *Restam:* *' + segs + 's*' + extraSnipe,
        mentions: [remetente]
      }, { quoted: msg });
    }
  }

  return false;
}

module.exports = { comandoInvestLeilao };
