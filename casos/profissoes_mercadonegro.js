const fs = require('fs');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');
const caminhoClas = './dados/clas.json';

function lerClas() { return fs.existsSync(caminhoClas) ? JSON.parse(fs.readFileSync(caminhoClas)) : {}; }
function salvarClas(c) { fs.writeFileSync(caminhoClas, JSON.stringify(c, null, 2)); }

const PROFISSOES = {
  '1': { id: 'alquimista', nome: '🧪 Alquimista Sombrio', renda24h: 150000, desc: '+0.5%/h no *investir e salário de 150k/24h' },
  '2': { id: 'cacador', nome: '🏺 Caçador de Relíquias', renda24h: 180000, desc: '+25% sangue no *cacar e salário de 180k/24h' },
  '3': { id: 'apostador', nome: '🎰 Mestre do Cassino', renda24h: 165000, desc: '+8% sorte em apostas e salário de 165k/24h' },
  '4': { id: 'assassino', nome: '🗡️ Assassino das Sombras', renda24h: 200000, desc: '+25% sucesso no *roubar e salário de 200k/24h' },
  '5': { id: 'pescador', nome: '🎣 Pescador Abissal', renda24h: 220000, desc: '+30% peso e valor na pesca e salário de 220k/24h' },
  '6': { id: 'ferreiro', nome: '⚒️ Ferreiro de Relíquias', renda24h: 240000, desc: '-15% desconto na *loja e salário de 240k/24h' },
  '7': { id: 'guerreiro', nome: '⚔️ Senhor da Guerra', renda24h: 260000, desc: '+15% dano de anime em Boss/PvP e 260k/24h' },
  '8': { id: 'banqueiro', nome: '🏦 Banqueiro Imperial', renda24h: 300000, desc: '+1% juros/h no *investir e salário de 300k/24h' }
};

const ITENS_NEGROS = {
  '1': { nome: '⚡ Pergaminho Sem Cooldown (Zera espera do *cacar)', custo: 150000 },
  '2': { nome: '🧪 Elixir de Mana Total (100/100 Mana na hora)', custo: 80000 },
  '3': { nome: '📜 Contrato de Anistia (Zera suas derrotas seguidas)', custo: 250000 },
  '4': { nome: '👑 Coroa Vazia Ancestral (+1 Coroa na mochila)', custo: 5000000 }
};

async function comandoProfMercadoNegro({ remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  const db = lerDbRapido();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const u = db[remetente];

  if (['profissao', 'escolherprof', 'trabalharprof'].includes(comando)) {
    if (comando === 'profissao') {
      const atual = u.profissao ? PROFISSOES[u.profissao]?.nome : '_Nenhuma escolhida_';
      let txt = `🎭 *PROFISSÕES VAMPÍRICAS (Turno 1x a cada 24h)*\nAtual: *${atual}*\n\n`;
      for (const [k, pr] of Object.entries(PROFISSOES)) txt += `*${k}.* *${pr.nome}*\n   ↳ _${pr.desc}_\n`;
      return responder(txt + `\n👉 Escolher: *${p}escolherprof [1-8]*\n👉 Coletar salário (24h): *${p}trabalharprof*`);
    }
    if (comando === 'escolherprof') {
      const esc = String(args[0] || '').trim();
      if (!PROFISSOES[esc]) return responder(`❌ Escolha de *1 a 8*! Veja em *${p}profissao*.`);
      if (u.profissao && (u.sangue || 0) < 50000) return responder('🩸 Trocar de profissão custa *50.000 🩸*!');
      if (u.profissao) u.sangue -= 50000;
      u.profissao = esc; salvarDbRapido(db);
      return responder(`✅ Agora você é *${PROFISSOES[esc].nome}*! Use *${p}trabalharprof* 1x a cada 24h.`);
    }
    if (!u.profissao || !PROFISSOES[u.profissao]) return responder(`ℹ️ Escolha uma profissão primeiro em *${p}profissao*!`);
    const cd24 = 24 * 3600000;
    if (Date.now() - (u.ultimoTrabProf || 0) < cd24) {
      const rest = cd24 - (Date.now() - u.ultimoTrabProf);
      return responder(`⏳ Próximo turno libera em *${Math.floor(rest / 3600000)}h ${Math.ceil((rest % 3600000) / 60000)}m*!`);
    }
    const pr = PROFISSOES[u.profissao];
    const ganho = Math.floor(pr.renda24h * (1 + (u.prestigio || 0) * 0.10));
    u.ultimoTrabProf = Date.now(); u.sangue = (u.sangue || 0) + ganho;
    salvarDbRapido(db);
    return responder(`💼 *TURNO CONCLUÍDO (${pr.nome})*\n🩸 Você recebeu *+${fmtNum(ganho)} 🩸*!`);
  }

  if (comando === 'mercadonegro' || comando === 'comprarsombrio') {
    if (comando === 'mercadonegro') {
      let txt = '🕶️ *MERCADO NEGRO CLANDESTINO*\n\n';
      for (const [k, it] of Object.entries(ITENS_NEGROS)) txt += `*${k}.* *${it.nome}* — *${fmtNum(it.custo)} 🩸*\n`;
      return responder(txt + `\n👉 Comprar: *${p}comprarsombrio [1-4]*`);
    }
    const item = ITENS_NEGROS[String(args[0] || '').trim()];
    if (!item) return responder('❌ Escolha de *1 a 4*!');
    if ((u.sangue || 0) < item.custo) return responder(`🩸 Custa *${fmtNum(item.custo)} 🩸*.`);
    u.sangue -= item.custo;
    if (args[0] === '1') { u.ultimoTrabalho = 0; u.ultimaCaca = 0; }
    if (args[0] === '2') u.mana = 100;
    if (args[0] === '3') u.derrotasSeguidas = 0;
    if (args[0] === '4') u.coroas = Math.min(5, (u.coroas || 0) + 1);
    salvarDbRapido(db);
    return responder(`🕶️✅ *COMPRA CONCLUÍDA:* *${item.nome}*`);
  }

  if (comando === 'cla' && String(args[0] || '').toLowerCase() === 'missao') {
    const clas = lerClas();
    const entry = Object.entries(clas).find(([, c]) => c.lider === remetente || c.sublider === remetente || (c.membros || []).includes(remetente));
    if (!entry) return responder('🏰 Você não pertence a nenhum clã!');
    const [, cla] = entry;
    const hoje = new Date().toISOString().slice(0, 10);
    if (cla.missaoDia === hoje && cla.missaoResgatada) return responder('✅ Missão de hoje já concluída!');
    if (cla.missaoDia !== hoje) { cla.missaoDia = hoje; cla.missaoProgresso = 0; cla.missaoResgatada = false; }
    cla.missaoProgresso = Math.min(10, (cla.missaoProgresso || 0) + 1);
    if (cla.missaoProgresso >= 10 && !cla.missaoResgatada) {
      cla.missaoResgatada = true; cla.cofre = (cla.cofre || 0) + 1500000; salvarClas(clas);
      return responder('🎉🏰 *MISSÃO DO CLÃ CONCLUÍDA (10/10)!* *+1.500.000 🩸* no cofre!');
    }
    salvarClas(clas);
    return responder(`📜 *MISSÃO DO CLÃ:* *${cla.missaoProgresso}/10*`);
  }
  return false;
}
module.exports = { comandoProfMercadoNegro };
