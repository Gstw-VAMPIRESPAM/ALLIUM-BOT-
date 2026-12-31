const crypto = require('crypto');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

const VARA_GRAMA = { id: "grama", nome: "Vara de Grama 🌱 (Padrão)", preco: 0, quebra: 0, raridade: 0, desc: "Grátis e inquebrável (sem bônus)" };
const VARAS_PESCA = {
  '1': { id: 'madeira', nome: 'Vara de Madeira 🪵', preco: 500, quebra: 0.25, raridade: 0, desc: 'Básica (25% chance de quebrar)' },
  '2': { id: 'bambu', nome: 'Vara de Bambu 🎋', preco: 5000, quebra: 0.18, raridade: 0.15, desc: '18% quebra | +15% peixes raros' },
  '3': { id: 'carbono', nome: 'Vara de Carbono 🎣', preco: 50000, quebra: 0.12, raridade: 0.35, desc: '12% quebra | +35% peixes raros' },
  '4': { id: 'titanio', nome: 'Vara de Titânio ⚡', preco: 500000, quebra: 0.07, raridade: 0.60, desc: '7% quebra | +60% peixes raros' },
  '5': { id: 'mitica', nome: 'Vara Abissal Mítica 🔱', preco: 5000000, quebra: 0.03, raridade: 1.00, desc: '3% quebra | +100% peixes raros' }
};

const ACESSORIOS_PESCA = {
  '6': { id: 'linha', nome: 'Linha de Aço 🧵', preco: 15000, tipo: 'equip', desc: 'Reduz chance da vara quebrar em -20%' },
  '7': { id: 'anzol', nome: 'Anzol Dourado 🪝', preco: 25000, tipo: 'equip', desc: '+25% chance de peixes Raros/Míticos' },
  '8': { id: 'chumbo', nome: 'Chumbo Abissal ⚓', preco: 20000, tipo: 'equip', desc: '+30% peso (kg) e valor dos peixes' },
  '9': { id: 'carretel', nome: 'Carretel Turbo ⚙️', preco: 30000, tipo: 'equip', desc: 'Reduz espera da pesca para 20 min' },
  '10': { id: 'iscas', nome: 'Balde de Iscas (5x) 🪣', preco: 8000, tipo: 'consumivel', desc: '5 iscas: evita falha (bota velha) na pesca' },
  '11': { id: 'caixapesca', nome: 'Caixa de Pesca 🧰', preco: 40000, tipo: 'caixa', desc: 'Sorteia acessórios ou vara rara!' }
};

function initPescaUser(u) {
  if (!u.pescaGear) u.pescaGear = { vara: null, linha: false, anzol: false, chumbo: false, carretel: false, iscas: 0 };
  return u.pescaGear;
}

async function comandoPescaLoja({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  if (!['lojapesca', 'pescaloja', 'comprarpesca', 'equippesca', 'minhavara'].includes(comando)) return false;

  const db = lerDbRapido();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const u = db[remetente];
  const gear = initPescaUser(u);

  if (comando === 'equippesca' || comando === 'minhavara') {
    const vInfo = gear.vara ? Object.values(VARAS_PESCA).find(v => v.id === gear.vara) : VARA_GRAMA;
    const eqs = [
      gear.linha ? '🧵 Linha de Aço (-20% quebra)' : null,
      gear.anzol ? '🪝 Anzol Dourado (+25% raridade)' : null,
      gear.chumbo ? '⚓ Chumbo Abissal (+30% kg/valor)' : null,
      gear.carretel ? '⚙️ Carretel Turbo (CD 20m)' : null
    ].filter(Boolean);
    return responder(
      '🎣 *SEU EQUIPAMENTO DE PESCA*\n\n' +
      '🪄 *Vara Atual:* ' + (vInfo ? '*' + vInfo.nome + '*' : '*Vara de Grama 🌱 (Padrão)*') + '\n' +
      '🪣 *Iscas na Bolsa:* *' + (gear.iscas || 0) + '*\n' +
      '🔩 *Acessórios na Vara:*\n' + (eqs.length ? eqs.map(e => '• ' + e).join('\n') : '_Nenhum equipado_') +
      '\n\n⚠️ _Nota: Se a vara quebrar, os acessórios instalados nela se perdem juntos!_'
    );
  }

  if (comando === 'lojapesca' || comando === 'pescaloja') {
    let txtV = '';
    for (const [k, v] of Object.entries(VARAS_PESCA)) {
      txtV += `*${k}.* *${v.nome}* — *${fmtNum(v.preco)} 🩸*\n   ↳ _${v.desc}_\n`;
    }
    let txtA = '';
    for (const [k, a] of Object.entries(ACESSORIOS_PESCA)) {
      txtA += `*${k}.* *${a.nome}* — *${fmtNum(a.preco)} 🩸*\n   ↳ _${a.desc}_\n`;
    }
    return responder(
      `🎣🏪 *LOJA OFICIAL DE PESCA*\n💰 *Seu Saldo:* *${fmtNum(u.sangue || 0)} 🩸*\n\n` +
      `🪄 *VARAS DE PESCA*\n${txtV}\n` +
      `🧰 *ACESSÓRIOS, ISCAS & CAIXAS*\n${txtA}\n` +
      `👉 Comprar: *${p}comprarpesca [1-11]* | Ver sua vara: *${p}minhavara*`
    );
  }

  if (comando === 'comprarpesca') {
    const id = String(args[0] || '').trim();
    const vara = VARAS_PESCA[id];
    const ac = ACESSORIOS_PESCA[id];
    if (!vara && !ac) return responder(`❌ Item inválido! Veja a lista em *${p}lojapesca*.`);

    if (vara) {
      if ((u.sangue || 0) < vara.preco) return responder(`🩸 Saldo insuficiente (*${fmtNum(vara.preco)} 🩸*).`);
      u.sangue -= vara.preco;
      gear.vara = vara.id;
      salvarDbRapido(db);
      return responder(`🪄✅ Você comprou e equipou a *${vara.nome}*! Agora já pode usar *${p}pescar*!`);
    }

    if ((u.sangue || 0) < ac.preco) return responder(`🩸 Saldo insuficiente (*${fmtNum(ac.preco)} 🩸*).`);
    if (ac.tipo === 'equip' && !gear.vara) return responder(`⚠️ Compre uma vara primeiro (*${p}comprarpesca 1*) antes de equipar acessórios nela!`);
    if (ac.tipo === 'equip' && gear[ac.id]) return responder(`✅ Sua vara já está equipada com *${ac.nome}*!`);

    u.sangue -= ac.preco;
    if (ac.tipo === 'equip') {
      gear[ac.id] = true;
      salvarDbRapido(db);
      return responder(`🔩✅ *${ac.nome}* instalado na sua vara de pesca!`);
    }
    if (ac.id === 'iscas') {
      gear.iscas = (gear.iscas || 0) + 5;
      salvarDbRapido(db);
      return responder(`🪣✅ Você comprou um *Balde de Iscas*! Total de iscas: *${gear.iscas}*.`);
    }
    if (ac.id === 'caixapesca') {
      const premios = [
        () => { gear.iscas = (gear.iscas || 0) + 12; return '🪣 *+12 Iscas Frescas*'; },
        () => { gear.linha = true; return '🧵 *Linha de Aço* instalada'; },
        () => { gear.anzol = true; return '🪝 *Anzol Dourado* instalado'; },
        () => { gear.chumbo = true; return '⚓ *Chumbo Abissal* instalado'; },
        () => { gear.vara = 'titanio'; return '🪄⚡ *Vara de Titânio* equipada'; }
      ];
      const ganho = premios[crypto.randomInt(0, premios.length)]();
      salvarDbRapido(db);
      return responder(`🧰✨ *CAIXA DE PESCA ABERTA!* Você ganhou: ${ganho}!`);
    }
  }
  return false;
}

module.exports = { comandoPescaLoja, VARAS_PESCA, VARA_GRAMA, initPescaUser };
