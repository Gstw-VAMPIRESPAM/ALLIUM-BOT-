const crypto = require('crypto');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

const VARA_GRAMA = { id: 'grama', nome: 'Vara de Grama 🌱', preco: 0, quebra: 0, raridade: 0, maxProf: 150, desc: 'Grátis (até 150m | vulnerável a Carpa/Peixe-Boi)' };
const VARAS_PESCA = {
  '1': { id: 'madeira', nome: 'Vara de Madeira 🪵', preco: 800, quebra: 0.22, raridade: 0.12, maxProf: 450, desc: 'Até 450m | +12% raros (Peixe-Boi come!)' },
  '2': { id: 'bambu', nome: 'Vara de Bambu 🎋', preco: 6000, quebra: 0.17, raridade: 0.28, maxProf: 1200, desc: 'Até 1.200m | +28% raros (resiste Peixe-Boi)' },
  '3': { id: 'fibra', nome: 'Vara de Fibra de Vidro 🧵', preco: 30000, quebra: 0.14, raridade: 0.45, maxProf: 2800, desc: 'Até 2.800m | +45% raros' },
  '4': { id: 'carbono', nome: 'Vara de Carbono 🎣', preco: 150000, quebra: 0.11, raridade: 0.65, maxProf: 5200, desc: 'Até 5.200m | +65% raros' },
  '5': { id: 'titanio', nome: 'Vara de Titânio ⚡', preco: 750000, quebra: 0.08, raridade: 0.90, maxProf: 8500, desc: 'Até 8.500m | +90% raros' },
  '6': { id: 'adamantium', nome: 'Vara de Adamantium 🛡️', preco: 3500000, quebra: 0.05, raridade: 1.20, maxProf: 11000, desc: 'Até 11.000m (Fossa Hadal) | +120% raros' },
  '7': { id: 'poseidon', nome: 'Tridente de Poseidon 🔱', preco: 18000000, quebra: 0.03, raridade: 1.55, maxProf: 15000, desc: 'Até 15.000m (Bermudas) | +155% raros' },
  '8': { id: 'mitica', nome: 'Vara Cósmica Astral 🌌', preco: 90000000, quebra: 0.015, raridade: 2.10, maxProf: 25000, desc: 'Até 25.000m (Mar Cósmico) | +210% raros' }
};

const ACESSORIOS_PESCA = {
  '9': { id: 'linha', nome: 'Linha de Aço 🧵', preco: 15000, tipo: 'equip', desc: '+800m profundidade e -20% quebra' },
  '10': { id: 'anzol', nome: 'Anzol Dourado 🪝', preco: 25000, tipo: 'equip', desc: '+25% chance de peixes raros' },
  '11': { id: 'chumbo', nome: 'Chumbo de Tungstênio ⚓', preco: 22000, tipo: 'equip', desc: '+2.200m profundidade e +30% peso (kg)' },
  '12': { id: 'carretel', nome: 'Carretel de Profundidade ⚙️', preco: 40000, tipo: 'equip', desc: '+1.800m profundidade, +25% valor e +15% XP' },
  '13': { id: 'sonar', nome: 'Batiscafo / Sonar Abissal 📡', preco: 80000, tipo: 'equip', desc: '+6.500m profundidade (alcança Fossa/Bermudas/Cósmico)' },
  '14': { id: 'rede', nome: 'Rede de Malha Fina 🕸️', preco: 45000, tipo: 'equip', desc: 'Impede que o Mandi destrua seu anzol!' },
  '15': { id: 'iscas', nome: 'Balde de Iscas (5x) 🪣', preco: 8000, tipo: 'consumivel', desc: '5 iscas: +20% sorte na fisgada' },
  '16': { id: 'iscasluxo', nome: 'Isca Bioluminescente (3x) 🌟', preco: 30000, tipo: 'consumivel', desc: '3 iscas especiais: +55% sorte na fisgada' },
  '17': { id: 'caixapesca', nome: 'Caixa de Pesca 🧰', preco: 50000, tipo: 'caixa', desc: 'Sorteia acessórios, iscas ou vara superior!' }
};

function initPescaUser(u) {
  if (!u.pescaGear) u.pescaGear = { vara: null, linha: false, anzol: false, chumbo: false, carretel: false, sonar: false, rede: false, iscas: 0, iscasLuxo: 0 };
  return u.pescaGear;
}

async function comandoPescaLoja({ remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  if (!['lojapesca', 'pescaloja', 'comprarpesca', 'equippesca', 'minhavara'].includes(comando)) return false;

  const db = lerDbRapido();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const u = db[remetente];
  const gear = initPescaUser(u);

  if (comando === 'equippesca' || comando === 'minhavara') {
    const vInfo = gear.vara ? (Object.values(VARAS_PESCA).find(v => v.id === gear.vara) || VARA_GRAMA) : VARA_GRAMA;
    const profMax = (vInfo.maxProf || 150) + (gear.linha ? 800 : 0) + (gear.chumbo ? 2200 : 0) + (gear.carretel ? 1800 : 0) + (gear.sonar ? 6500 : 0);
    const eqs = [
      gear.linha ? '🧵 Linha de Aço (+800m)' : null,
      gear.anzol ? '🪝 Anzol Dourado (+25% raridade)' : null,
      gear.chumbo ? '⚓ Chumbo Tungstênio (+2.200m / +30% kg)' : null,
      gear.carretel ? '⚙️ Carretel Profundidade (+1.800m / +25% 🩸)' : null,
      gear.sonar ? '📡 Batiscafo Sonar (+6.500m)' : null,
      gear.rede ? '🕸️ Rede Malha Fina (protege anzol)' : null
    ].filter(Boolean);
    return responder(
      `🎣 *SEU EQUIPAMENTO DE PESCA*\n\n🪄 *Vara:* *${vInfo.nome}*\n📏 *Alcance Máximo:* *${fmtNum(profMax)}m*\n` +
      `🪣 *Iscas Comuns:* *${gear.iscas || 0}* | 🌟 *Bioluminescentes:* *${gear.iscasLuxo || 0}*\n` +
      `🔩 *Acessórios:*\n${eqs.length ? eqs.map(e => '• ' + e).join('\n') : '_Nenhum equipado_'}`
    );
  }

  if (comando === 'lojapesca' || comando === 'pescaloja') {
    let txtV = Object.entries(VARAS_PESCA).map(([k, v]) => `*${k}.* *${v.nome}* — *${fmtNum(v.preco)} 🩸*\n   ↳ _${v.desc}_`).join('\n');
    let txtA = Object.entries(ACESSORIOS_PESCA).map(([k, a]) => `*${k}.* *${a.nome}* — *${fmtNum(a.preco)} 🩸*\n   ↳ _${a.desc}_`).join('\n');
    return responder(`🎣🏪 *LOJA OFICIAL DE PESCA*\n💰 *Saldo:* *${fmtNum(u.sangue || 0)} 🩸*\n\n🪄 *VARAS*\n${txtV}\n\n🧰 *ACESSÓRIOS & ISCAS*\n${txtA}\n\n👉 *${p}comprarpesca [1-17]* | *${p}minhavara*`);
  }

  if (comando === 'comprarpesca') {
    const id = String(args[0] || '').trim();
    const vara = VARAS_PESCA[id], ac = ACESSORIOS_PESCA[id];
    if (!vara && !ac) return responder(`❌ Item inválido! Veja *${p}lojapesca*.`);
    if (vara) {
      if ((u.sangue || 0) < vara.preco) return responder(`🩸 Custa *${fmtNum(vara.preco)} 🩸*.`);
      u.sangue -= vara.preco; gear.vara = vara.id; salvarDbRapido(db);
      return responder(`🪄✅ Comprou e equipou *${vara.nome}* (Alcance: *${fmtNum(vara.maxProf)}m*)!`);
    }
    if ((u.sangue || 0) < ac.preco) return responder(`🩸 Custa *${fmtNum(ac.preco)} 🩸*.`);
    if (ac.tipo === 'equip' && gear[ac.id]) return responder(`✅ Você já possui *${ac.nome}* equipado!`);
    u.sangue -= ac.preco;
    if (ac.tipo === 'equip') { gear[ac.id] = true; salvarDbRapido(db); return responder(`🔩✅ *${ac.nome}* equipado!`); }
    if (ac.id === 'iscas') { gear.iscas = (gear.iscas || 0) + 5; salvarDbRapido(db); return responder(`🪣✅ *+5 Iscas* (Total: *${gear.iscas}*)!`); }
    if (ac.id === 'iscasluxo') { gear.iscasLuxo = (gear.iscasLuxo || 0) + 3; salvarDbRapido(db); return responder(`🌟✅ *+3 Iscas Bioluminescentes* (Total: *${gear.iscasLuxo}*)!`); }
    if (ac.id === 'caixapesca') {
      const premios = [
        () => { gear.iscasLuxo = (gear.iscasLuxo || 0) + 5; return '🌟 *+5 Iscas Bioluminescentes*'; },
        () => { gear.linha = true; return '🧵 *Linha de Aço*'; },
        () => { gear.anzol = true; return '🪝 *Anzol Dourado*'; },
        () => { gear.carretel = true; return '⚙️ *Carretel de Profundidade*'; },
        () => { gear.sonar = true; return '📡 *Batiscafo / Sonar Abissal*'; },
        () => { gear.vara = 'adamantium'; return '🪄🛡️ *Vara de Adamantium*'; }
      ];
      const ganho = premios[crypto.randomInt(0, premios.length)](); salvarDbRapido(db);
      return responder(`🧰✨ *CAIXA DE PESCA:* Você ganhou ${ganho}!`);
    }
  }
  return false;
}
module.exports = { comandoPescaLoja, VARAS_PESCA, VARA_GRAMA, initPescaUser };
