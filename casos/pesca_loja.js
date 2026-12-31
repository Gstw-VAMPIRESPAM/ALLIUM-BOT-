const crypto = require('crypto');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

const VARA_GRAMA = { id: 'grama', nome: 'Vara de Grama 🌱 (Padrão)', preco: 0, quebra: 0, raridade: 0, desc: 'Grátis e inquebrável (sem bônus)' };
const VARAS_PESCA = {
  '1': { id: 'madeira', nome: 'Vara de Madeira 🪵', preco: 500, quebra: 0.22, raridade: 0.10, desc: '22% quebra | +10% raros' },
  '2': { id: 'bambu', nome: 'Vara de Bambu 🎋', preco: 5000, quebra: 0.17, raridade: 0.25, desc: '17% quebra | +25% raros' },
  '3': { id: 'fibra', nome: 'Vara de Fibra de Vidro 🧵', preco: 25000, quebra: 0.14, raridade: 0.40, desc: '14% quebra | +40% raros' },
  '4': { id: 'carbono', nome: 'Vara de Carbono 🎣', preco: 120000, quebra: 0.11, raridade: 0.60, desc: '11% quebra | +60% raros' },
  '5': { id: 'titanio', nome: 'Vara de Titânio ⚡', preco: 600000, quebra: 0.08, raridade: 0.85, desc: '8% quebra | +85% raros' },
  '6': { id: 'adamantium', nome: 'Vara de Adamantium 🛡️', preco: 3000000, quebra: 0.05, raridade: 1.15, desc: '5% quebra | +115% raros' },
  '7': { id: 'poseidon', nome: 'Tridente de Poseidon 🔱', preco: 15000000, quebra: 0.03, raridade: 1.50, desc: '3% quebra | +150% raros' },
  '8': { id: 'mitica', nome: 'Vara Cósmica Astral 🌌', preco: 75000000, quebra: 0.015, raridade: 2.00, desc: '1.5% quebra | +200% raros' }
};

const ACESSORIOS_PESCA = {
  '9': { id: 'linha', nome: 'Linha de Aço 🧵', preco: 15000, tipo: 'equip', desc: 'Reduz chance da vara quebrar em -20%' },
  '10': { id: 'anzol', nome: 'Anzol Dourado 🪝', preco: 25000, tipo: 'equip', desc: '+25% chance de peixes Raros/Míticos' },
  '11': { id: 'chumbo', nome: 'Chumbo Abissal ⚓', preco: 20000, tipo: 'equip', desc: '+30% peso (kg) e valor dos peixes' },
  '12': { id: 'carretel', nome: 'Carretel Turbo ⚙️', preco: 35000, tipo: 'equip', desc: '+25% Valor de Venda e +15% XP na pesca' },
  '13': { id: 'sonar', nome: 'Sonar Abissal 📡', preco: 60000, tipo: 'equip', desc: 'Aumenta chance de áreas raras (Bermudas/Cósmico)' },
  '14': { id: 'rede', nome: 'Rede de Malha Fina 🕸️', preco: 45000, tipo: 'equip', desc: 'Impede que o Mandi destrua seu anzol!' },
  '15': { id: 'iscas', nome: 'Balde de Iscas (5x) 🪣', preco: 8000, tipo: 'consumivel', desc: '5 iscas: 0% chance de vir bota/lixo' },
  '16': { id: 'iscasluxo', nome: 'Isca Bioluminescente (3x) 🌟', preco: 30000, tipo: 'consumivel', desc: '3 iscas especiais: +50% sorte na fisgada' },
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
    const eqs = [
      gear.linha ? '🧵 Linha de Aço (-20% quebra)' : null,
      gear.anzol ? '🪝 Anzol Dourado (+25% raridade)' : null,
      gear.chumbo ? '⚓ Chumbo Abissal (+30% kg/valor)' : null,
      gear.carretel ? '⚙️ Carretel Turbo (+25% 🩸 / +15% XP)' : null,
      gear.sonar ? '📡 Sonar Abissal (+áreas raras)' : null,
      gear.rede ? '🕸️ Rede Malha Fina (protege contra Mandi)' : null
    ].filter(Boolean);
    return responder(
      `🎣 *SEU EQUIPAMENTO DE PESCA*\n\n🪄 *Vara:* *${vInfo.nome}*\n` +
      `🪣 *Iscas Comuns:* *${gear.iscas || 0}* | 🌟 *Bioluminescentes:* *${gear.iscasLuxo || 0}*\n` +
      `🔩 *Acessórios:*\n${eqs.length ? eqs.map(e => '• ' + e).join('\n') : '_Nenhum equipado_'}`
    );
  }

  if (comando === 'lojapesca' || comando === 'pescaloja') {
    let txtV = Object.entries(VARAS_PESCA).map(([k, v]) => `*${k}.* *${v.nome}* — *${fmtNum(v.preco)} 🩸* _(${v.desc})_`).join('\n');
    let txtA = Object.entries(ACESSORIOS_PESCA).map(([k, a]) => `*${k}.* *${a.nome}* — *${fmtNum(a.preco)} 🩸* _(${a.desc})_`).join('\n');
    return responder(`🎣🏪 *LOJA OFICIAL DE PESCA*\n💰 *Saldo:* *${fmtNum(u.sangue || 0)} 🩸*\n\n🪄 *VARAS*\n${txtV}\n\n🧰 *ACESSÓRIOS & ISCAS*\n${txtA}\n\n👉 *${p}comprarpesca [1-17]* | *${p}minhavara*`);
  }

  if (comando === 'comprarpesca') {
    const id = String(args[0] || '').trim();
    const vara = VARAS_PESCA[id], ac = ACESSORIOS_PESCA[id];
    if (!vara && !ac) return responder(`❌ Item inválido! Veja *${p}lojapesca*.`);
    if (vara) {
      if ((u.sangue || 0) < vara.preco) return responder(`🩸 Custa *${fmtNum(vara.preco)} 🩸*.`);
      u.sangue -= vara.preco; gear.vara = vara.id; salvarDbRapido(db);
      return responder(`🪄✅ Comprou e equipou *${vara.nome}*!`);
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
        () => { gear.carretel = true; return '⚙️ *Carretel Turbo*'; },
        () => { gear.sonar = true; return '📡 *Sonar Abissal*'; },
        () => { gear.vara = 'adamantium'; return '🪄🛡️ *Vara de Adamantium*'; }
      ];
      const ganho = premios[crypto.randomInt(0, premios.length)](); salvarDbRapido(db);
      return responder(`🧰✨ *CAIXA DE PESCA:* Você ganhou ${ganho}!`);
    }
  }
  return false;
}
module.exports = { comandoPescaLoja, VARAS_PESCA, VARA_GRAMA, initPescaUser };
