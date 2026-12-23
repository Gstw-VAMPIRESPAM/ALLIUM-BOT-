const fs = require('fs');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';
const caminhoClas = './dados/clas.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }
function lerClas() { return fs.existsSync(caminhoClas) ? JSON.parse(fs.readFileSync(caminhoClas)) : {}; }
function salvarClas(c) { fs.writeFileSync(caminhoClas, JSON.stringify(c, null, 2)); }

const PROFISSOES = {
  '1': { id: 'alquimista', nome: '🧪 Alquimista Sombrio', renda30m: 25000, desc: '+20% lucro no *resgatar e renda de 25k/30m' },
  '2': { id: 'cacador', nome: '🏺 Caçador de Relíquias', renda30m: 30000, desc: '+25% sangue no *cacar e renda de 30k/30m' },
  '3': { id: 'apostador', nome: '🎰 Mestre do Cassino', renda30m: 28000, desc: '+8% sorte em apostas e renda de 28k/30m' },
  '4': { id: 'assassino', nome: '🗡️ Assassino das Sombras', renda30m: 32000, desc: '+25% sucesso no *roubar e renda de 32k/30m' }
};

const ITENS_NEGROS = {
  '1': { nome: '⚡ Pergaminho Sem Cooldown (Zera espera do *cacar)', custo: 150000 },
  '2': { nome: '🧪 Elixir de Mana Total (100/100 Mana na hora)', custo: 80000 },
  '3': { nome: '📜 Contrato de Anistia (Zera suas derrotas seguidas)', custo: 250000 },
  '4': { nome: '👑 Coroa Vazia Ancestral (+1 Coroa na mochila)', custo: 5000000 }
};

async function comandoProfMercadoNegro({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  const db = lerDb();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const u = db[remetente];

  // 1. PROFISSÕES (*profissao | *escolherprof [1-4] | *trabalharprof)
  if (['profissao', 'escolherprof', 'trabalharprof'].includes(comando)) {
    if (comando === 'profissao') {
      const atual = u.profissao ? PROFISSOES[u.profissao]?.nome : '_Nenhuma escolhida_';
      let txt = '🎭 *PROFISSÕES VAMPÍRICAS*\nSua profissão atual: *' + atual + '*\n\n';
      for (const [k, pr] of Object.entries(PROFISSOES)) {
        txt += '*' + k + '.* *' + pr.nome + '*\n   ↳ _' + pr.desc + '_\n\n';
      }
      txt += '👉 Escolher: *' + p + 'escolherprof [1-4]*\n👉 Coletar turno (30m): *' + p + 'trabalharprof*';
      return responder(txt);
    }

    if (comando === 'escolherprof') {
      const esc = String(args[0] || '').trim();
      if (!PROFISSOES[esc]) return responder('❌ Escolha de *1 a 4*! Veja em *' + p + 'profissao*.');
      if (u.profissao && (u.sangue || 0) < 50000) return responder('🩸 Trocar de profissão custa *50.000 🩸*!');
      if (u.profissao) u.sangue -= 50000;
      u.profissao = esc;
      salvarDb(db);
      return responder('✅ Agora você é *' + PROFISSOES[esc].nome + '*!\nUse *' + p + 'trabalharprof* a cada 30 min para lucrar!');
    }

    if (!u.profissao || !PROFISSOES[u.profissao]) return responder('ℹ️ Escolha uma profissão primeiro em *' + p + 'profissao*!');
    if (Date.now() - (u.ultimoTrabProf || 0) < 1800000) {
      const m = Math.ceil((1800000 - (Date.now() - u.ultimoTrabProf)) / 60000);
      return responder('⏳ Seu próximo turno de *' + PROFISSOES[u.profissao].nome + '* libera em *' + m + ' min*!');
    }
    const pr = PROFISSOES[u.profissao];
    u.ultimoTrabProf = Date.now();
    u.sangue = (u.sangue || 0) + pr.renda30m;
    salvarDb(db);
    return responder('💼 *TURNO CONCLUÍDO (' + pr.nome + ')*\n🩸 Você ganhou *+' + fmtNum(pr.renda30m) + ' 🩸*!');
  }

  // 2. MERCADO NEGRO (*mercadonegro | *comprarsombrio [1-4])
  if (comando === 'mercadonegro' || comando === 'comprarsombrio') {
    if (comando === 'mercadonegro') {
      let txt = '🕶️ *MERCADO NEGRO CLANDESTINO*\n\n';
      for (const [k, it] of Object.entries(ITENS_NEGROS)) {
        txt += '*' + k + '.* *' + it.nome + '* — *' + fmtNum(it.custo) + ' 🩸*\n';
      }
      txt += '\n👉 Comprar: *' + p + 'comprarsombrio [1-4]*';
      return responder(txt);
    }

    const esc = String(args[0] || '').trim();
    const item = ITENS_NEGROS[esc];
    if (!item) return responder('❌ Escolha de *1 a 4*! Veja em *' + p + 'mercadonegro*.');
    if ((u.sangue || 0) < item.custo) return responder('🩸 Saldo insuficiente (*' + fmtNum(item.custo) + ' 🩸*).');

    u.sangue -= item.custo;
    if (esc === '1') u.ultimaCaca = 0;
    if (esc === '2') u.mana = 100;
    if (esc === '3') u.derrotasSeguidas = 0;
    if (esc === '4') u.coroas = Math.min(5, (u.coroas || 0) + 1);
    salvarDb(db);
    return responder('🕶️✅ *COMPRA CLANDESTINA CONCLUÍDA!*\nVocê adquiriu: *' + item.nome + '*');
  }

  // 3. MISSÃO COOPERATIVA DE CLÃ (*cla missao)
  if (comando === 'cla' && String(args[0] || '').toLowerCase() === 'missao') {
    const clas = lerClas();
    const entry = Object.entries(clas).find(([, c]) => c.lider === remetente || c.sublider === remetente || (c.membros || []).includes(remetente));
    if (!entry) return responder('🏰 Você não pertence a nenhum clã!');
    const [, cla] = entry;
    const hoje = new Date().toISOString().slice(0, 10);

    if (cla.missaoDia === hoje && cla.missaoResgatada) {
      return responder('✅ A Missão Cooperativa de hoje do clã *' + cla.nome + '* já foi concluída (*+1.500.000 🩸* no cofre)!');
    }
    if (cla.missaoDia !== hoje) {
      cla.missaoDia = hoje;
      cla.missaoProgresso = 0;
      cla.missaoResgatada = false;
    }

    cla.missaoProgresso = Math.min(10, (cla.missaoProgresso || 0) + 1);
    if (cla.missaoProgresso >= 10 && !cla.missaoResgatada) {
      cla.missaoResgatada = true;
      cla.cofre = (cla.cofre || 0) + 1500000;
      salvarClas(clas);
      return responder('🎉🏰 *MISSÃO DO CLÃ CONCLUÍDA (10/10)!!*\n*+1.500.000 🩸* foram depositados no cofre de *' + cla.nome + '*!');
    }

    salvarClas(clas);
    return responder(
      '📜 *MISSÃO DIÁRIA DO CLÃ (' + cla.nome + ')*\n' +
      '📊 *Progresso coletivo:* *' + cla.missaoProgresso + ' / 10* contribuições\n' +
      '🎁 *Recompensa ao completar:* *+1.500.000 🩸* no cofre do clã!\n' +
      '👉 _Cada membro pode usar *' + p + 'cla missao* para avançar o progresso!_'
    );
  }

  return false;
}

module.exports = { comandoProfMercadoNegro };
