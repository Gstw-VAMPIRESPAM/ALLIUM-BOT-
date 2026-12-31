const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const { VARAS_PESCA, VARA_GRAMA, initPescaUser } = require('./pesca_loja');
const { AREAS_PESCA, PEIXES_COMPLETOS, getMundoPesca, fmtPesoPesca, registrarGrupoPesca, lerGruposPesca } = require('./pesca_mundo');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

function lerDb() { return lerDbRapido(); }
function salvarDb(db) { salvarDbRapido(db); }

const SORTEIOS_ATIVOS = new Map();

async function comandoPescaSorteio({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  const db = lerDb();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const u = db[remetente];
  if (msg?.pushName && msg.pushName !== 'Usuário') u.nome = msg.pushName;

  if (comando === 'areapesca' || comando === 'areaspesca' || comando === 'localpesca') {
    const esc = String(args[0] || '').trim();
    if (!esc || !AREAS_PESCA[esc]) {
      let txt = `🗺️🎣 *ÁREAS DE PESCA*\nÁrea atual: *${(AREAS_PESCA[u.areaPesca || '1'] || AREAS_PESCA['1']).nome}*\n\n`;
      for (const [k, a] of Object.entries(AREAS_PESCA)) {
        txt += `*${k}.* *${a.nome}* — ${a.custo === 0 ? '*Grátis*' : `*${fmtNum(a.custo)} 🩸/viagem*`}\n   ↳ _Peso ${a.multPeso}x | Valor ${a.multVal}x_\n`;
      }
      return responder(txt + `\n👉 Viajar para área: *${p}areapesca [1-4]*`);
    }
    const area = AREAS_PESCA[esc];
    if (area.custo > 0 && (u.sangue || 0) < area.custo) return responder(`🩸 Custa *${fmtNum(area.custo)} 🩸* para viajar até *${area.nome}*!`);
    if (area.custo > 0) u.sangue -= area.custo;
    u.areaPesca = esc;
    salvarDb(db);
    return responder(`⛵✅ Você viajou para *${area.nome}*! Agora suas pescas acontecem lá!`);
  }

  if (['pescar', 'pesca', 'rankpesca', 'toppesca'].includes(comando)) {
    const semAtual = Math.floor(Date.now() / (7 * 86400000));
    if (comando === 'rankpesca' || comando === 'toppesca') {
      const topP = Object.entries(db)
        .filter(([, x]) => x.pescaSem === semAtual && (x.maiorPeixeKg || 0) > 0)
        .sort((a, b) => (b[1].maiorPeixeKg || 0) - (a[1].maiorPeixeKg || 0))
        .slice(0, 7);
      if (!topP.length) return responder(`🎣 Nenhum recorde de pesca registrado nesta semana ainda! Use *${p}pescar*.`);
      const linhas = topP.map(([jid, x], i) => `*${i + 1}º* *${x.nome || jid.split('@')[0]}* — *${fmtPesoPesca(x.maiorPeixeKg)}* (${x.maiorPeixeNome})`).join('\n');
      return responder(`🏆🎣 *RANKING SEMANAL DE PESCA*\n\n${linhas}`);
    }

    registrarGrupoPesca(from);
    if (Date.now() - (u.ultimaPesca || 0) < 10000) {
      const segs = Math.ceil((10000 - (Date.now() - u.ultimaPesca)) / 1000);
      return responder(`🎣 Aguarde *${segs}s* para lançar a linha novamente!`);
    }
    u.ultimaPesca = Date.now();

    const gear = initPescaUser(u);
    const varaAtual = gear.vara ? (Object.values(VARAS_PESCA).find(v => v.id === gear.vara) || VARA_GRAMA) : VARA_GRAMA;
    const areaAtual = AREAS_PESCA[u.areaPesca || '1'] || AREAS_PESCA['1'];
    const mundo = getMundoPesca();

    const temIsca = (gear.iscas || 0) > 0;
    if (temIsca) gear.iscas -= 1;
    if (crypto.randomInt(1, 101) <= (temIsca ? 0 : 20)) {
      salvarDb(db);
      const falhas = ['🥾 Uma bota velha furada!', '🌿 Só algas enroscadas no anzol!', '💨 O peixe arrebentou a linha e fugiu!'];
      return responder(`🎣 *PESCA FRACASSADA!* ${falhas[crypto.randomInt(0, falhas.length)]} (0 🩸)`);
    }

    const poolArea = PEIXES_COMPLETOS.slice(areaAtual.minTier);
    const multRar = (1 + (varaAtual.raridade || 0) + (gear.anzol ? 0.25 : 0)) * mundo.bRar * mundo.evento.multRar;
    const pesosAjustados = poolArea.map((px, idx) => idx > poolArea.length / 2 ? px.peso * multRar : px.peso);
    const somaPesos = pesosAjustados.reduce((s, w) => s + w, 0);
    let r = Math.random() * somaPesos;
    let pEscolhido = poolArea[0];
    for (let i = 0; i < poolArea.length; i++) {
      if (r < pesosAjustados[i]) { pEscolhido = poolArea[i]; break; }
      r -= pesosAjustados[i];
    }

    const lev = (u.petsEquipados || []).find(x => x.id === 'leviata');
    const multPet = lev ? 1.35 : 1;
    const multChumbo = (gear.chumbo ? 1.30 : 1) * (u.profissao === '5' ? 1.30 : 1);
    const fatorTam = (crypto.randomInt(60, 230) / 100) * areaAtual.multPeso * mundo.bPeso * mundo.evento.multPeso * multChumbo * multPet;
    const kgNum = Number((pEscolhido.kgBase * fatorTam).toFixed(1));

    if (u.pescaSem !== semAtual || kgNum > (u.maiorPeixeKg || 0)) {
      u.pescaSem = semAtual; u.maiorPeixeKg = kgNum; u.maiorPeixeNome = pEscolhido.nome;
    }

    const ganhoPeixe = Math.floor(pEscolhido.val * areaAtual.multVal * mundo.evento.multVal * multChumbo * multPet * (1 + Math.min(80, u.nivel || 1) * 0.03));
    const xpPeixe = Math.round(pEscolhido.xp * areaAtual.multVal * 0.6);
    u.sangue = (u.sangue || 0) + ganhoPeixe;
    u.xp = (u.xp || 0) + xpPeixe;

    let avisoQuebra = '';
    if (varaAtual.quebra > 0) {
      const chQuebra = Math.max(0.01, varaAtual.quebra - (gear.linha ? 0.20 : 0));
      if (Math.random() < chQuebra) {
        u.pescaGear = { vara: null, linha: false, anzol: false, chumbo: false, carretel: false, iscas: gear.iscas || 0 };
        avisoQuebra = `\n💥⚠️ *SUA ${varaAtual.nome.toUpperCase()} QUEBROU!* Voltou para a *Vara de Grama 🌱*.`;
      }
    }
    salvarDb(db);

    const pesoFormatado = fmtPesoPesca(kgNum);
    if (pEscolhido.raro || kgNum >= 5000) {
      const nick = (u.nome || remetente.split('@')[0]).replace(/@/g, '');
      const alertaTxt = `🚨🎣 *ALERTA GLOBAL DE PESCA MONSTRUOSA!!*\n\n🏆 O pescador *${nick}* acabou de fisgar um(a) *${pEscolhido.nome}* pesando *${pesoFormatado}* em *${areaAtual.nome}*!`;
      for (const gId of lerGruposPesca()) {
        sock.sendMessage(gId, { text: alertaTxt }).catch(() => {});
      }
    }

    return responder(
      `🎣🌊 *PESCA — ${areaAtual.nome.toUpperCase()}*\n` +
      `🕒 *Hora Local:* ${mundo.horaStr} (${mundo.periodo})\n` +
      `🌦️ *Clima/Evento:* *${mundo.evento.nome}*\n\n` +
      `🐟 *Criatura:* *${pEscolhido.nome}*\n` +
      `⚖️ *Peso:* *${pesoFormatado}*\n` +
      `🩸 *Venda:* *+${fmtNum(ganhoPeixe)} 🩸* | ⭐ *+${xpPeixe} XP*\n` +
      `🪄 *Vara:* ${varaAtual.nome} | 🏆 *${p}rankpesca* | 🗺️ *${p}areapesca*` + avisoQuebra
    );
  }

  if (comando === 'sorteio' || comando === 'entrarsorteio') {
    if (comando === 'sorteio') {
      if (SORTEIOS_ATIVOS.has(from)) return responder(`🎁 Já existe um sorteio aberto! Entre com *${p}entrarsorteio*!`);
      const val = parseValorAposta(args[0], u.sangue || 0);
      if (!val || val < 500 || (u.sangue || 0) < val) return responder(`🩸 Use: *${p}sorteio [valor] [segundos]* (mínimo 500 🩸)`);
      const segs = Math.max(15, Math.min(180, parseInt(args[1], 10) || 30));
      u.sangue -= val; salvarDb(db);
      SORTEIOS_ATIVOS.set(from, { criador: remetente, premio: val, lista: [] });
      setTimeout(async () => {
        const s = SORTEIOS_ATIVOS.get(from); SORTEIOS_ATIVOS.delete(from);
        if (!s || !s.lista.length) {
          const dbR = lerDb();
          if (s?.criador && dbR[s.criador]) { dbR[s.criador].sangue = (dbR[s.criador].sangue || 0) + (s.premio || 0); salvarDb(dbR); }
          return sock.sendMessage(from, { text: '💨 *Sorteio cancelado* (ninguém participou). Valor devolvido!' }).catch(() => {});
        }
        const win = s.lista[crypto.randomInt(0, s.lista.length)];
        const dbW = lerDb();
        if (dbW[win]) dbW[win].sangue = (dbW[win].sangue || 0) + s.premio;
        salvarDb(dbW);
        await sock.sendMessage(from, { text: `🎉🎁 *VENCEDOR DO SORTEIO:* @${win.split('@')[0]} (*+${fmtNum(s.premio)} 🩸*)!`, mentions: [win] }).catch(() => {});
      }, segs * 1000);
      return sock.sendMessage(from, { text: `🎁✨ *SORTEIO INICIADO POR @${remetente.split('@')[0]}!*\n💰 *Prêmio:* *${fmtNum(val)} 🩸* (${segs}s)\n👉 Digite *${p}entrarsorteio*!`, mentions: [remetente] }, { quoted: msg });
    }
    const s = SORTEIOS_ATIVOS.get(from);
    if (!s) return responder('ℹ️ Nenhum sorteio ativo!');
    if (s.lista.includes(remetente)) return responder('✅ Você já está participando!');
    s.lista.push(remetente);
    return responder(`🎟️ Confirmado! (*${s.lista.length} participante(s)*)`);
  }
  return false;
}
module.exports = { comandoPescaSorteio };
