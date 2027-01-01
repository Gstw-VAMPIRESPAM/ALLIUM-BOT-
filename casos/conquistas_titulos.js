const config = require('../config');
const { PEIXES_COMPLETOS, fmtPesoPesca } = require('./pesca_mundo');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

const TITULOS_TOP1_SEMANAIS = [
  '🏆 Imperador Semanal da Noite 👑',
  '🔥 Lenda Viva da Semana ⚡',
  '🩸 Soberano Absoluto do Sangue 🔱',
  '🌌 Campeão Astral da Temporada ✨',
  '🐉 Conquistador Supremo do Abismo 🌊',
  '💎 Magnata Imortal da Semana 💰',
  '⚔️ Senhor Invicto da Arena 🛡️',
  '🦇 Monarca da Lua Carmesim 🌕',
  '👁️ Oráculo Supremo de Allium 🔮',
  '👑 Divindade Reinante da Semana 🌟'
];

function desbloquearSecreto(u, nomeTitulo, alertas) {
  if (!Array.isArray(u.titulosObtidos)) u.titulosObtidos = [];
  if (!u.titulosObtidos.includes(nomeTitulo)) {
    u.titulosObtidos.push(nomeTitulo);
    alertas.push(`🏆✨ *TÍTULO SECRETO DESBLOQUEADO:* *${nomeTitulo}*!`);
  }
}

function verificarConquistasUsuario(u, db) {
  const alertas = [];
  const pescas = u.totalPescas || 0;
  const mandis = u.totalMandis || 0;
  const maxKg = u.maiorPeixeKg || 0;
  const albumCount = Object.keys(u.albumPesca || {}).length;

  // Pesca
  if (pescas >= 10) desbloquearSecreto(u, '🎣 Pescador das Sombras (Segredo)', alertas);
  if (pescas >= 100) desbloquearSecreto(u, '🌊 Lobo dos Mares Abissais (Segredo)', alertas);
  if (pescas >= 500) desbloquearSecreto(u, '🔱 Mestre Supremo das Marés (Segredo)', alertas);
  if (mandis >= 3) desbloquearSecreto(u, '🐟⚡ Vítima Oficial do Mandi (Segredo)', alertas);
  if (mandis >= 5) desbloquearSecreto(u, 'só mandí, só mandí.. 🐟⚡', alertas);
  if (maxKg >= 10000) desbloquearSecreto(u, '🐋 Pescador de Toneladas (Segredo)', alertas);
  if (maxKg >= 500000) desbloquearSecreto(u, '🌌 Caçador de Leviatãs Cósmicos (Segredo)', alertas);
  if (albumCount >= 25) desbloquearSecreto(u, '📖 Biólogo do Abismo (25+ Espécies)', alertas);
  if (albumCount >= PEIXES_COMPLETOS.length) desbloquearSecreto(u, '👑 Mestre Completo do Álbum Aquático', alertas);

  // Games & Progresso
  if ((u.nivel || 1) >= 15) desbloquearSecreto(u, '🩸 Caçador de Yharnam (Bloodborne)', alertas);
  if ((u.nivel || 1) >= 35) desbloquearSecreto(u, '💍 Maculado do Anel Prístino (Elden Ring)', alertas);
  if ((u.nivel || 1) >= 60) desbloquearSecreto(u, '⚔️ Fantasma de Esparta (God of War)', alertas);
  if ((u.vitorias || 0) >= 25) desbloquearSecreto(u, '🥷 Fantasma de Tsushima (Segredo)', alertas);
  if ((u.vitorias || 0) >= 100) desbloquearSecreto(u, '🗡️ Herói de Hyrule (Zelda)', alertas);
  if ((u.sangue || 0) >= 10000000) desbloquearSecreto(u, '🦾 Lenda de Night City (Cyberpunk)', alertas);
  if ((u.sangue || 0) >= 1000000000) desbloquearSecreto(u, '🐉 Dovahkiin: Nascido do Dragão (Skyrim)', alertas);
  if (((u.petsEquipados?.length || 0) + (u.petsGuardados?.length || 0)) >= 10) desbloquearSecreto(u, '🐾 Mestre Treinador de Familiares (Pokémon)', alertas);

  // Top 1 Semanal Rotativo (10 titulos diferentes mudando toda semana)
  if (db) {
    const sem = Math.floor(Date.now() / (7 * 86400000));
    const titSem = TITULOS_TOP1_SEMANAIS[sem % TITULOS_TOP1_SEMANAIS.length];
    const topSangue = Object.values(db).sort((a, b) => (b.sangue || 0) - (a.sangue || 0))[0];
    const topXp = Object.values(db).sort((a, b) => (b.xp || 0) - (a.xp || 0))[0];
    const topVit = Object.values(db).sort((a, b) => (b.vitorias || 0) - (a.vitorias || 0))[0];
    const topPesca = Object.values(db).filter(x => x.pescaSem === sem).sort((a, b) => (b.maiorPeixeKg || 0) - (a.maiorPeixeKg || 0))[0];
    if (u === topSangue || u === topXp || u === topVit || u === topPesca) {
      desbloquearSecreto(u, titSem, alertas);
    }
  }
  return alertas;
}

async function comandoConquistasTitulos({ remetente, msg, comando, responder }) {
  const p = config.prefixo || '*';
  const db = lerDbRapido();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const u = db[remetente];

  if (comando === 'pricarmesim' || comando === 'priametista') {
    if (!u.conjuge && !u.casadoCom) return responder(`💔 Este segredo exige que você esteja *casado(a)*! Use *${p}casar @alguem* primeiro.`);
    const tit = comando === 'pricarmesim' ? '👑💫príncipe carmesim 🍁♥️' : '👑✨princesa ametista💜🪻';
    if (!Array.isArray(u.titulosObtidos)) u.titulosObtidos = [];
    const novo = !u.titulosObtidos.includes(tit);
    if (novo) u.titulosObtidos.push(tit);
    u.titulo = tit;
    salvarDbRapido(db);
    return responder(novo
      ? `🎉💍 *SEGREDO REAL DESBLOQUEADO!!*\nVocê obteve e equipou o título secreto: *${tit}*!`
      : `👑 Título secreto *${tit}* equipado!`);
  }

  if (comando === 'albumpesca' || comando === 'album' || comando === 'colecaopesca') {
    const alb = u.albumPesca || {};
    const chaves = Object.keys(alb);
    if (!chaves.length) return responder(`📖🎣 *SEU ÁLBUM DE PESCA ESTÁ VAZIO!*\nUse *${p}pescar* para começar a catalogar as *${PEIXES_COMPLETOS.length}* espécies!`);
    const linhas = PEIXES_COMPLETOS
      .filter(px => alb[px.nome])
      .map(px => `✅ *${px.nome}* — Recorde: *${fmtPesoPesca(alb[px.nome].maxKg)}* _(${alb[px.nome].qtd}x)_`)
      .join('\n');
    return responder(
      `📖🎣 *ÁLBUM DE PESCA (${chaves.length}/${PEIXES_COMPLETOS.length} ESPÉCIES)*\n\n` +
      `${linhas}\n\n` +
      `🏆 _Use *${p}conquistas* para ver seus títulos secretos de pesca!_`
    );
  }

  if (comando === 'conquistas' || comando === 'secretos' || comando === 'titulossecretos') {
    const alertas = verificarConquistasUsuario(u, db);
    if (alertas.length) salvarDbRapido(db);
    const sem = Math.floor(Date.now() / (7 * 86400000));
    const titSem = TITULOS_TOP1_SEMANAIS[sem % TITULOS_TOP1_SEMANAIS.length];
    return responder(
      `🏆🕵️ *CONQUISTAS & TÍTULOS SECRETOS*\n\n` +
      `👑 *Título Top 1 desta Semana:* *${titSem}*\n` +
      `_(Fique em 1º lugar no *${p}top*, *${p}topxp*, *${p}topvitorias* ou *${p}rankpesca* para desbloquear!)_\n\n` +
      `🎣 *Progresso na Pesca:*\n` +
      `• Pescas realizadas: *${u.totalPescas || 0}*\n` +
      `• Espécies no Álbum: *${Object.keys(u.albumPesca || {}).length}/${PEIXES_COMPLETOS.length}*\n` +
      `• Ferroadas de Mandi: *${u.totalMandis || 0}*\n\n` +
      `💡 _Existem 18+ títulos secretos ocultos por marcos de pesca, games, riqueza, casamento e comandos secretos!_` +
      (alertas.length ? `\n\n${alertas.join('\n')}` : '')
    );
  }
  return false;
}

module.exports = { comandoConquistasTitulos, verificarConquistasUsuario };
