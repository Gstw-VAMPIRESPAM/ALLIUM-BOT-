const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

function fmtRestante(ult, cdMs) {
  const rest = cdMs - (Date.now() - (ult || 0));
  if (rest <= 0) return '✅ *Pronto!*';
  const h = Math.floor(rest / 3600000);
  const m = Math.floor((rest % 3600000) / 60000);
  const s = Math.ceil((rest % 60000) / 1000);
  return h > 0 ? `⏳ *${h}h ${m}m*` : (m > 0 ? `⏳ *${m}m ${s}s*` : `⏳ *${s}s*`);
}

async function comandoPrestigioCd({ remetente, msg, comando, args, isDono, isSubdono, responder }) {
  const p = config.prefixo || '*';
  if (!['prestigio', 'renascer', 'cd', 'tempos', 'cooldowns'].includes(comando)) return false;

  const db = lerDbRapido();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const u = db[remetente];

  if (comando === 'cd' || comando === 'tempos' || comando === 'cooldowns') {
    const ehStaff = isDono || isSubdono;
    const eq = Array.isArray(u.petsEquipados) ? u.petsEquipados : [];
    const cdCaca = ehStaff ? 15000 : (eq.some(x => x.id === 'gargula') ? 600000 : 900000);
    const cdPesca = ehStaff ? 15000 : 45 * 60000;
    return responder(
      `⏱️ *PAINEL DE COOLDOWNS — ${(u.nome || 'Vampiro').toUpperCase()}*\n\n` +
      `🦇 *Caçar (${p}cacar):* ${fmtRestante(u.ultimoTrabalho, cdCaca)}\n` +
      `🎣 *Pescar (${p}pescar):* ${fmtRestante(u.ultimaPesca, cdPesca)}\n` +
      `🩸 *Diário (${p}diario):* ${fmtRestante(u.ultimoDiario, 12 * 3600000)}\n` +
      `🧰 *Baú (${p}bau):* ${fmtRestante(u.ultimoBau, 6 * 3600000)}\n` +
      `🎡 *Roleta (${p}roleta):* ${fmtRestante(u.ultimaRoleta6h, 6 * 3600000)}\n` +
      `🔮 *Tarô (${p}taro):* ${fmtRestante(u.ultimoTaro, 2 * 3600000)}\n` +
      `💼 *Profissão (${p}trabalharprof):* ${fmtRestante(u.ultimoTrabProf, 24 * 3600000)}\n` +
      `🥷 *Roubar (${p}roubar):* ${fmtRestante(u.ultimoRoubo, 120000)}`
    );
  }

  const nivelAtual = u.prestigio || 0;
  const custo = Math.pow(10, 9 + nivelAtual); // 1B, 10B, 100B, 1T...
  if (String(args[0] || '').toLowerCase() !== 'confirmar') {
    return responder(
      `⭐ *SISTEMA DE PRESTÍGIO VAMPÍRICO*\n\n` +
      `🏅 *Estrelas atuais:* *${nivelAtual}⭐* (+${nivelAtual * 10}% lucro permanente em caça, pesca e profissão)\n` +
      `💰 *Custo próximo Prestígio:* *${fmtNum(custo)} 🩸* _(reseta sua carteira livre para 10.000 🩸)_\n\n` +
      `👉 Para renascer agora, digite: *${p}prestigio confirmar*`
    );
  }
  if ((u.sangue || 0) < custo) return responder(`🩸 Você precisa de *${fmtNum(custo)} 🩸* na carteira livre para prestigiar!`);
  u.sangue = 10000;
  u.prestigio = nivelAtual + 1;
  if (!Array.isArray(u.titulosObtidos)) u.titulosObtidos = [];
  const titP = `Ascendente ${u.prestigio}⭐`;
  if (!u.titulosObtidos.includes(titP)) u.titulosObtidos.push(titP);
  u.titulo = titP;
  salvarDbRapido(db);
  return responder(`🌟 *RENASCIMENTO CONCLUÍDO!!*\nVocê alcançou o *Prestígio ${u.prestigio}⭐*! Ganhou o título *${titP}* e *+${u.prestigio * 10}%* de bônus permanente!`);
}

module.exports = { comandoPrestigioCd };
