const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

const PREMIOS_ROLETA = [
  { nome: '🩸 +15.000 Sangue', tipo: 'sangue', val: 15000 },
  { nome: '🩸 +100.000 Sangue', tipo: 'sangue', val: 100000 },
  { nome: '🔥 JACKPOT DA ROLETA (+1.000.000 🩸)', tipo: 'sangue', val: 1000000 },
  { nome: '⭐ +1.000 XP Vampírico', tipo: 'xp', val: 1000 },
  { nome: '👑 +1 Coroa Vazia', tipo: 'coroa', val: 1 },
  { nome: '📕 +1 Bíblia do Rei', tipo: 'biblia', val: 1 }
];

async function comandoCofreRoleta({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  if (!['cofre', 'guardar', 'sacarcofre', 'roleta'].includes(comando)) return false;

  const db = lerDb();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const u = db[remetente];

  // 1. COFRE PESSOAL BLINDADO (*cofre | *guardar [val/%] | *sacarcofre [val/%])
  if (comando === 'cofre') {
    return responder(
      '🔐 *COFRE PESSOAL BLINDADO*\n' +
      '_(Protege seu sangue contra *' + p + 'roubar*, *' + p + 'assaltar* e *' + p + 'apostar 100%*)_\n\n' +
      '🏦 *No Cofre:* *' + fmtNum(u.cofrePessoal || 0) + ' 🩸*\n' +
      '👛 *Na Carteira:* *' + fmtNum(u.sangue || 0) + ' 🩸*\n\n' +
      '👉 Guardar: *' + p + 'guardar [valor/%/tudo]*\n' +
      '👉 Sacar: *' + p + 'sacarcofre [valor/%/tudo]*'
    );
  }

  if (comando === 'guardar') {
    const val = parseValorAposta(args[0], u.sangue || 0);
    if (!val || val < 1 || val > (u.sangue || 0)) return responder('🩸 Informe um valor válido da sua carteira! Ex: *' + p + 'guardar 50%*');
    u.sangue -= val;
    u.cofrePessoal = (u.cofrePessoal || 0) + val;
    salvarDb(db);
    return responder('🔐 Guardou *' + fmtNum(val) + ' 🩸* no Cofre Blindado!\n🏦 *Total no Cofre:* *' + fmtNum(u.cofrePessoal) + ' 🩸*');
  }

  if (comando === 'sacarcofre') {
    const val = parseValorAposta(args[0], u.cofrePessoal || 0);
    if (!val || val < 1 || val > (u.cofrePessoal || 0)) return responder('🔐 Informe um valor válido do seu cofre! Ex: *' + p + 'sacarcofre tudo*');
    u.cofrePessoal -= val;
    u.sangue = (u.sangue || 0) + val;
    salvarDb(db);
    return responder('👛 Sacou *' + fmtNum(val) + ' 🩸* para sua carteira!\n👛 *Carteira atual:* *' + fmtNum(u.sangue) + ' 🩸*');
  }

  // 2. ROLETA GRÁTIS A CADA 6 HORAS (*roleta)
  if (comando === 'roleta') {
    const cd = 6 * 3600000;
    if (Date.now() - (u.ultimaRoleta6h || 0) < cd) {
      const mins = Math.ceil((cd - (Date.now() - u.ultimaRoleta6h)) / 60000);
      const hrs = Math.floor(mins / 60);
      return responder('🎡 Você já girou a Roleta da Fortuna! Volte em *' + hrs + 'h ' + (mins % 60) + 'm*.');
    }
    u.ultimaRoleta6h = Date.now();
    const sorteado = PREMIOS_ROLETA[crypto.randomInt(0, PREMIOS_ROLETA.length)];
    if (sorteado.tipo === 'sangue') u.sangue = (u.sangue || 0) + sorteado.val;
    if (sorteado.tipo === 'xp') u.xp = (u.xp || 0) + sorteado.val;
    if (sorteado.tipo === 'coroa') u.coroas = Math.min(5, (u.coroas || 0) + 1);
    if (sorteado.tipo === 'biblia') u.biblias = (u.biblias || 0) + 1;
    salvarDb(db);
    return responder('🎡✨ *ROLETA DA FORTUNA GIRANDO...*\n\n🎁 *Você ganhou:* *' + sorteado.nome + '*!');
  }

  return false;
}

module.exports = { comandoCofreRoleta };
