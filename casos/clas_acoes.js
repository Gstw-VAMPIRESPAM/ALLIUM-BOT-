const fs = require('fs');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';
const caminhoClas = './dados/clas.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }
function lerClas() { return fs.existsSync(caminhoClas) ? JSON.parse(fs.readFileSync(caminhoClas)) : {}; }
function salvarClas(c) { fs.writeFileSync(caminhoClas, JSON.stringify(c, null, 2)); }

function getCotacoesAcoes() {
  const ciclo = Math.floor(Date.now() / (30 * 60 * 1000)); // muda a cada 30 min
  const calc = (base, salt) => {
    const osc = Math.sin(ciclo * salt) * 0.45 + Math.cos((ciclo + salt) * 1.7) * 0.25;
    return Math.max(100, Math.round(base * (1 + osc)));
  };
  return {
    DRAC: { nome: 'Drácula Corp 🧛', preco: calc(1000, 1.3) },
    LUA:  { nome: 'Eclipse Lunar 🌑', preco: calc(2500, 2.1) },
    SANG: { nome: 'Banco Carmesim 🩸', preco: calc(5000, 0.9) },
    ALHO: { nome: 'Caçadores S.A. 🧄', preco: calc(1500, 2.7) }
  };
}

async function comandoClasAcoes({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo;

  // ==========================================================
  // 1. SISTEMA DE CLÃS (*cla criar | *cla entrar | *cla doar | *cla | *rankcla)
  // ==========================================================
  if (comando === 'cla' || comando === 'clã' || comando === 'rankcla') {
    const db = lerDb();
    const clas = lerClas();
    if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    const user = db[remetente];

    if (comando === 'rankcla') {
      const top = Object.values(clas).sort((a, b) => (b.cofre || 0) - (a.cofre || 0)).slice(0, 5);
      if (!top.length) return responder('🏰 Nenhum clã fundado ainda! Crie o primeiro com *' + p + 'cla criar [Nome]* (50.000 🩸).');
      let txt = '🏰 *RANKING DOS CLÃS (TOP 5)*\n\n';
      top.forEach((c, i) => {
        txt += '*' + (i + 1) + 'º* *' + c.nome + '*\n   💰 Cofre: *' + fmtNum(c.cofre) + ' 🩸* | 👥 Membros: ' + c.membros.length + '\n\n';
      });
      return responder(txt);
    }

    const sub = (args[0] || '').toLowerCase();

    if (sub === 'criar') {
      if (user.cla) return responder('⚠️ Você já pertence ao clã *' + user.cla + '*! Use *' + p + 'cla sair* primeiro.');
      const nomeCla = args.slice(1).join(' ').trim().slice(0, 25);
      if (!nomeCla) return responder('🏰 Digite o nome do clã! Ex: *' + p + 'cla criar Ordem Carmesim*');
      const keyCla = nomeCla.toLowerCase();
      if (clas[keyCla]) return responder('❌ Já existe um clã com esse nome!');
      if ((user.sangue || 0) < 50000) return responder('🩸 Custa *50.000 🩸* para fundar um clã!');

      user.sangue -= 50000;
      user.cla = nomeCla;
      clas[keyCla] = { nome: nomeCla, lider: remetente, cofre: 0, membros: [remetente] };
      salvarDb(db);
      salvarClas(clas);
      return responder('🏰 *CLÃ FUNDADO COM SUCESSO!*\n👑 *Clã:* *' + nomeCla + '*\n👉 Convide amigos com: *' + p + 'cla entrar ' + nomeCla + '*');
    }

    if (sub === 'entrar') {
      if (user.cla) return responder('⚠️ Você já está no clã *' + user.cla + '*.');
      const busca = args.slice(1).join(' ').trim().toLowerCase();
      const alvoCla = Object.values(clas).find(c => c.nome.toLowerCase().includes(busca));
      if (!busca || !alvoCla) return responder('❌ Clã não encontrado! Veja a lista em *' + p + 'rankcla*.');
      alvoCla.membros.push(remetente);
      user.cla = alvoCla.nome;
      salvarDb(db);
      salvarClas(clas);
      return responder('🦇 Você entrou para o clã *' + alvoCla.nome + '*!');
    }

    if (sub === 'doar') {
      if (!user.cla) return responder('❌ Você não pertence a nenhum clã.');
      const c = clas[user.cla.toLowerCase()];
      const val = parseValorAposta(args[1], user.sangue || 0);
      if (!val || val < 100 || val > (user.sangue || 0)) return responder('🩸 Digite um valor válido para doar ao cofre do clã!');
      user.sangue -= val;
      c.cofre = (c.cofre || 0) + val;
      salvarDb(db);
      salvarClas(clas);
      return responder('🏰 Doou *' + fmtNum(val) + ' 🩸* ao cofre de *' + c.nome + '*!\n💰 *Total do Cofre:* *' + fmtNum(c.cofre) + ' 🩸*');
    }

    if (sub === 'sair') {
      if (!user.cla) return responder('ℹ️ Você não está em nenhum clã.');
      const c = clas[user.cla.toLowerCase()];
      if (c) {
        c.membros = c.membros.filter(m => m !== remetente);
        if (!c.membros.length) delete clas[user.cla.toLowerCase()];
      }
      const antigo = user.cla;
      delete user.cla;
      salvarDb(db);
      salvarClas(clas);
      return responder('🚪 Você saiu do clã *' + antigo + '*.');
    }

    if (!user.cla) {
      return responder(
        '🏰 *SISTEMA DE CLÃS*\n\n' +
        '• *' + p + 'cla criar [Nome]* (50.000 🩸)\n' +
        '• *' + p + 'cla entrar [Nome]*\n' +
        '• *' + p + 'cla doar [valor/%]*\n' +
        '• *' + p + 'rankcla* — Top Clãs'
      );
    }

    const meuCla = clas[user.cla.toLowerCase()];
    return responder(
      '🏰 *CLÃ: ' + meuCla.nome.toUpperCase() + '*\n\n' +
      '👑 *Líder:* @' + meuCla.lider.split('@')[0] + '\n' +
      '💰 *Cofre do Clã:* *' + fmtNum(meuCla.cofre || 0) + ' 🩸*\n' +
      '👥 *Membros:* ' + meuCla.membros.length + '\n\n' +
      '👉 *' + p + 'cla doar [valor]* | *' + p + 'cla sair* | *' + p + 'rankcla*'
    );
  }

  // ==========================================================
  // 2. BOLSA DE VALORES (*acoes | *compraracao [SIGLA] [qtd] | *venderacao [SIGLA] [qtd])
  // ==========================================================
  if (['bolsa', 'acoes', 'mercadoacoes', 'compraracao', 'venderacao'].includes(comando)) {
    const db = lerDb();
    if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    const user = db[remetente];
    if (!user.carteiraAcoes) user.carteiraAcoes = {};
    const cot = getCotacoesAcoes();

    if (['bolsa', 'acoes', 'mercadoacoes'].includes(comando)) {
      let txt = '📈 *BOLSA DE VALORES DO SUBMUNDO*\n_(Cotações atualizam a cada 30 min)_\n\n';
      for (const [sigla, info] of Object.entries(cot)) {
        const qtd = user.carteiraAcoes[sigla] || 0;
        txt += '• *' + sigla + '* (' + info.nome + ')\n   💵 Preço: *' + fmtNum(info.preco) + ' 🩸* | 📦 Você tem: *' + qtd + '*\n';
      }
      txt += '\n👉 *' + p + 'compraracao [SIGLA] [qtd]* | *' + p + 'venderacao [SIGLA] [qtd]*';
      return responder(txt);
    }

    const sigla = String(args[0] || '').toUpperCase();
    const qtd = Math.max(1, parseInt(args[1], 10) || 1);
    if (!cot[sigla]) return responder('❌ Sigla inválida! Use *DRAC*, *LUA*, *SANG* ou *ALHO*.');

    if (comando === 'compraracao') {
      const custo = cot[sigla].preco * qtd;
      if ((user.sangue || 0) < custo) return responder('🩸 Saldo insuficiente (*' + fmtNum(custo) + ' 🩸*).');
      user.sangue -= custo;
      user.carteiraAcoes[sigla] = (user.carteiraAcoes[sigla] || 0) + qtd;
      salvarDb(db);
      return responder('📈 Comprou *' + qtd + 'x ' + sigla + '* por *' + fmtNum(custo) + ' 🩸*!');
    }

    if (comando === 'venderacao') {
      const possui = user.carteiraAcoes[sigla] || 0;
      if (possui < qtd) return responder('❌ Você só possui *' + possui + '* ações de *' + sigla + '*.');
      const ganho = cot[sigla].preco * qtd;
      user.carteiraAcoes[sigla] -= qtd;
      user.sangue = (user.sangue || 0) + ganho;
      salvarDb(db);
      return responder('💰 Vendeu *' + qtd + 'x ' + sigla + '* e recebeu *+' + fmtNum(ganho) + ' 🩸*!');
    }
  }

  // 3. GUERRA DE CLÃS (*guerra @lider_rival [valor do cofre])
  if (comando === 'guerra' || comando === 'guerracla') {
    const db = lerDb();
    const clas = lerClas();
    const user = db[remetente];
    if (!user?.cla) return responder('❌ Você precisa pertencer a um clã!');
    const meuCla = clas[user.cla.toLowerCase()];
    if (!meuCla || meuCla.lider !== remetente) return responder('👑 Apenas o líder do clã pode declarar guerra!');

    const alvoJid = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const alvoUser = alvoJid ? db[alvoJid] : null;
    if (!alvoUser?.cla || alvoUser.cla.toLowerCase() === meuCla.nome.toLowerCase()) {
      return responder('⚔️ Marque o líder de outro clã! Ex: *' + p + 'guerra @lider 10000*');
    }
    const claRival = clas[alvoUser.cla.toLowerCase()];
    const valStr = args.find(a => !a.startsWith('@'));
    const aposta = parseValorAposta(valStr, meuCla.cofre || 0);
    if (!aposta || aposta < 1000 || (meuCla.cofre || 0) < aposta || (claRival.cofre || 0) < aposta) {
      return responder('💰 Ambos os clãs precisam ter pelo menos *' + fmtNum(aposta || 1000) + ' 🩸* no cofre!');
    }

    meuCla.cofre -= aposta;
    claRival.cofre -= aposta;
    const venceuMeu = Math.random() < 0.5;
    const ganhador = venceuMeu ? meuCla : claRival;
    ganhador.cofre += aposta * 2;
    salvarClas(clas);

    return responder(
      '⚔️ *GUERRA DE CLÃS!*\n\n' +
      '🏰 *' + meuCla.nome + '* 🆚 *' + claRival.nome + '*\n' +
      '🏆 *CLÃ VENCEDOR:* *' + ganhador.nome + '*!\n' +
      '💰 *Cofre do vencedor:* *' + fmtNum(ganhador.cofre) + ' 🩸* (+*' + fmtNum(aposta) + ' 🩸*)'
    );
  }

  return false;
}

module.exports = { comandoClasAcoes };
