const config = require('../config');
const { fmtNum, parseValorAposta, ehDonoOuBot } = require('./parser_apostas');
const { FAMILIARES_POOL } = require('./familiares_dados');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

const LEILOES_ATIVOS = new Map();

function migrarInvestAntigo(u) {
  if (u.investimento && u.investimento.valor > 0) {
    u.investido = (u.investido || 0) + u.investimento.valor;
    if (!u.investidoEm) u.investidoEm = u.investimento.inicio || Date.now();
    delete u.investimento;
  }
}

function taxaHoraUsuario(u) {
  let taxa = 0.04; // 4% por hora
  const serp = (u.petsEquipados || []).find(x => x.id === 'serpente_dourada');
  if (serp) taxa += Math.min(0.025, 0.01 + (serp.nivel || 1) * 0.001 + (serp.ascensao || 0) * 0.002);
  if (u.profissao === '1') taxa += 0.005; if (u.profissao === '8') taxa += 0.01; // +0.5% Alquimista
  return taxa;
}

async function finalizarLeilao(sock, from) {
  const l = LEILOES_ATIVOS.get(from);
  if (!l) return;
  LEILOES_ATIVOS.delete(from);
  if (l.timer) clearTimeout(l.timer);
  if (!l.maiorLicitante) return sock.sendMessage(from, { text: `🔨 *LEILÃO ENCERRADO!* Sem lances para *${l.premio.nome}*.` }).catch(() => {});
  const db = lerDbRapido();
  const win = db[l.maiorLicitante];
  if (!win || (win.sangue || 0) < l.lanceAtual) return sock.sendMessage(from, { text: '❌ *LEILÃO CANCELADO!* Saldo insuficiente.' }).catch(() => {});
  win.sangue -= l.lanceAtual;
  if (l.premio.categoria === 'pet') { if (!Array.isArray(win.petsGuardados)) win.petsGuardados = []; win.petsGuardados.push(l.premio.petObj); }
  else { if (!Array.isArray(win.titulosObtidos)) win.titulosObtidos = []; if (!win.titulosObtidos.includes(l.premio.tituloStr)) win.titulosObtidos.push(l.premio.tituloStr); win.titulo = l.premio.tituloStr; }
  salvarDbRapido(db);
  return sock.sendMessage(from, { text: `🔨 *VENDIDO!* @${l.maiorLicitante.split('@')[0]} arrematou *${l.premio.nome}* por *${fmtNum(l.lanceAtual)} 🩸*!`, mentions: [l.maiorLicitante] }).catch(() => {});
}

async function comandoInvestLeilao({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo;
  const db = lerDbRapido();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };

  if (['investidores', 'investimentos', 'listainvest'].includes(comando)) {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Comando exclusivo do Dono!');
    const lista = [];
    for (const [jid, u] of Object.entries(db)) {
      migrarInvestAntigo(u);
      if ((u.investido || 0) > 0) {
        const hrs = Math.min(24, Math.max(0, (Date.now() - (u.investidoEm || Date.now())) / 3600000));
        const lucro = Math.floor(u.investido * taxaHoraUsuario(u) * hrs);
        lista.push({ jid, val: u.investido, lucro, hrs: hrs.toFixed(1) });
      }
    }
    if (!lista.length) return responder('🏦 Nenhum jogador possui investimentos ativos no momento.');
    lista.sort((a, b) => b.val - a.val);
    const mentions = lista.map(x => x.jid.split(':')[0]);
    const txt = lista.map((x, i) => `*${i + 1}.* @${x.jid.split('@')[0]} — *${fmtNum(x.val)} 🩸* _(+${fmtNum(x.lucro)} 🩸 | ${x.hrs}h)_`).join('\n');
    return sock.sendMessage(from, { text: `🏦 *INVESTIDORES ATIVOS (${lista.length})*\n\n${txt}`, mentions }, { quoted: msg });
  }

  if (comando === 'investir' || comando === 'resgatar') {
    const u = db[remetente];
    migrarInvestAntigo(u);
    const hoje = new Date().toISOString().slice(0, 10);
    if (u.investDia !== hoje) { u.investDia = hoje; u.investUsosHoje = 0; }
    const taxa = taxaHoraUsuario(u);

    if (comando === 'investir') {
      const val = parseValorAposta(args[0], u.sangue || 0);
      if (!val || val < 100 || val > (u.sangue || 0)) {
        const hrs = u.investidoEm && u.investido > 0 ? Math.min(24, (Date.now() - u.investidoEm) / 3600000).toFixed(1) : '0.0';
        return responder(`🏦 *BANCO CARMESIM (${(taxa * 100).toFixed(1)}%/h | Teto 24h)*\n💰 *Aplicado:* *${fmtNum(u.investido || 0)} 🩸* (${hrs}h)\n📊 *Aplicações hoje:* ${u.investUsosHoje}/3\n👉 *${p}investir [valor/%]* | *${p}resgatar*`);
      }
      if ((u.investUsosHoje || 0) >= 3) return responder('⏳ Você já atingiu o limite de *3 aplicações por dia*! Resgate ou volte amanhã.');
      u.sangue -= val;
      u.investido = (u.investido || 0) + val;
      u.investUsosHoje = (u.investUsosHoje || 0) + 1;
      if (!u.investidoEm) u.investidoEm = Date.now();
      salvarDbRapido(db);
      return responder(`🏦 Aplicou *${fmtNum(val)} 🩸* a *${(taxa * 100).toFixed(1)}%/h* (máx. 24h)!\n💰 *Total aplicado:* *${fmtNum(u.investido)} 🩸* (${u.investUsosHoje}/3 usos hoje)`);
    }

    if (!u.investido || u.investido <= 0) return responder('ℹ️ Você não possui sangue investido.');
    const horas = Math.min(24, Math.max(0, (Date.now() - (u.investidoEm || Date.now())) / 3600000));
    const lucro = Math.floor(u.investido * taxa * horas);
    const total = u.investido + lucro;
    u.sangue = (u.sangue || 0) + total;
    u.investido = 0; u.investidoEm = 0;
    salvarDbRapido(db);
    return responder(`💰 *RESGATE CONCLUÍDO!*\n📈 *Rendimento (${horas.toFixed(1)}h a ${(taxa * 100).toFixed(1)}%/h):* *+${fmtNum(lucro)} 🩸*\n🩸 *Total recebido:* *+${fmtNum(total)} 🩸*`);
  }

  if (comando === 'leilao' || comando === 'lance') {
    const sub = String(args[0] || '').toLowerCase();
    if (comando === 'leilao' && sub === 'criar') {
      if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Apenas o Dono pode abrir leilões!');
      if (LEILOES_ATIVOS.has(from)) return responder('⚠️ Já existe um leilão rodando!');
      const ini = parseValorAposta(args[1], 1e24) || 10000;
      const tipo = args.slice(2).join(' ').trim();
      const raros = FAMILIARES_POOL.filter(f => !f.raridade.includes('Comum'));
      const escPet = raros[Math.floor(Math.random() * raros.length)];
      const premio = tipo.toLowerCase() === 'pet' ? { categoria: 'pet', nome: `🐾 ${escPet.nome}`, petObj: { ...escPet, nivel: 1, ascensao: 0 } } : { categoria: 'titulo', nome: `🏷️ ${tipo || 'Soberano do Eclipse 🌑'}`, tituloStr: tipo || 'Soberano do Eclipse 🌑' };
      LEILOES_ATIVOS.set(from, { premio, lanceAtual: ini, maiorLicitante: null, expiraEm: Date.now() + 90000, timer: setTimeout(() => finalizarLeilao(sock, from), 90000) });
      return responder(`🔨 *LEILÃO ABERTO!* ${premio.nome}\n💰 *Inicial:* *${fmtNum(ini)} 🩸* (90s)\n👉 *${p}lance [valor]*`);
    }
    const l = LEILOES_ATIVOS.get(from);
    if (!l) return responder('ℹ️ Nenhum leilão ativo.');
    if (comando === 'lance') {
      const u = db[remetente];
      const val = parseValorAposta(args[0], u.sangue || 0);
      if (!val || val <= l.lanceAtual || (u.sangue || 0) < val) return responder(`⚠️ Lance inválido ou menor que *${fmtNum(l.lanceAtual)} 🩸*!`);
      l.lanceAtual = val; l.maiorLicitante = remetente;
      return sock.sendMessage(from, { text: `🔥 @${remetente.split('@')[0]} cobriu com *${fmtNum(val)} 🩸*!`, mentions: [remetente] }, { quoted: msg });
    }
  }
  return false;
}
module.exports = { comandoInvestLeilao };
