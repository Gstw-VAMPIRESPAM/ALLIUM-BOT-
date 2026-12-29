const { lerDbRapido: _lerCache, salvarDbRapido: _salvarCache } = require("./cache_db");
const { bonusPetDadoGuerra } = require("./clas_territorios");
const crypto = require('crypto');
const GUERRAS_ATIVAS = new Map();
const fs = require('fs');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const caminhoDb = './dados/usuarios.json';
const caminhoClas = './dados/clas.json';

function lerDb() { return lerDbRapido(); }
function salvarDb(db) { salvarDbRapido(db); }
function lerClas() { return fs.existsSync(caminhoClas) ? JSON.parse(fs.readFileSync(caminhoClas)) : {}; }
function salvarClas(c) { fs.writeFileSync(caminhoClas, JSON.stringify(c, null, 2)); }

function getCotacoesAcoes() {
  const ciclo = Math.floor(Date.now() / (30 * 60 * 1000));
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
      const normC = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
      const alvoCla = Object.values(clas).find(c => normC(c.nome) === normC(busca)) || Object.values(clas).find(c => normC(c.nome).includes(normC(busca)));
      if (!busca || !alvoCla) return responder('❌ Clã não encontrado! Veja a lista em *' + p + 'rankcla*.');

      alvoCla.membros.push(remetente);
      user.cla = alvoCla.nome;
      salvarDb(db);
      salvarClas(clas);
      return responder('🦇 Você entrou para o clã *' + alvoCla.nome + '*!');
    }

    if (sub === 'nome' || sub === 'editar') {
      if (!user.cla) return responder('❌ Você não pertence a nenhum clã.');
      const keyAntiga = user.cla.toLowerCase();
      const c = clas[keyAntiga];
      if (!c) return responder('❌ Clã não encontrado.');
      if (c.lider !== remetente) return responder('⚠️ Apenas o líder do clã pode alterar o nome!');

      const novoNome = args.slice(1).join(' ').trim().slice(0, 25);
      if (!novoNome) return responder('✏️ Digite o novo nome! Ex: *' + p + 'cla nome Novos Imortais*');
      const novaKey = novoNome.toLowerCase();
      if (novaKey !== keyAntiga && clas[novaKey]) return responder('❌ Já existe outro clã com esse nome!');

      const nomeAntigo = c.nome;
      c.nome = novoNome;
      if (novaKey !== keyAntiga) {
        clas[novaKey] = c;
        delete clas[keyAntiga];
      }
      c.membros.forEach(membroId => {
        if (db[membroId]) db[membroId].cla = novoNome;
      });

      salvarDb(db);
      salvarClas(clas);
      return responder('✅ O nome do clã *' + nomeAntigo + '* foi alterado para *' + novoNome + '*!');
    }

    if (sub === 'membros') {
      if (!user.cla) return responder('❌ Você não pertence a nenhum clã.');
      const c = clas[user.cla.toLowerCase()];
      if (!c) return responder('❌ Clã não encontrado.');
      if (c.lider !== remetente) return responder('⚠️ Apenas o líder do clã pode ver a lista de membros!');

      let txt = '👥 *MEMBROS DO CLÃ: ' + c.nome.toUpperCase() + '*\n';
      txt += '📊 *Total:* ' + c.membros.length + ' membro(s)\n\n';
      c.membros.forEach((membroId, i) => {
        const cargo = membroId === c.lider ? '👑 Líder' : '🦇 Membro';
        const nomeUser = db[membroId]?.nome ? ' (' + db[membroId].nome + ')' : '';
        txt += '*' + (i + 1) + '.* @' + membroId.split('@')[0] + nomeUser + ' — ' + cargo + '\n';
      });

      await sock.sendMessage(from, { text: txt, mentions: c.membros }, { quoted: msg });
      return true;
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
      if (c && c.lider === remetente) {
        return responder('⚠️ O líder não pode sair sem dissolver o clã!\nUse *' + p + 'cla dissolver* se quiser apagar.');
      }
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

    if (sub === 'dissolver') {
      if (!user.cla) return responder('ℹ️ Você não está em nenhum clã.');
      const keyCla = user.cla.toLowerCase();
      const c = clas[keyCla];
      if (!c) {
        delete user.cla;
        salvarDb(db);
        return responder('ℹ️ Clã não encontrado, seu vínculo foi limpo.');
      }
      if (c.lider !== remetente) return responder('⚠️ Apenas o líder pode dissolver o clã!');

      const nomeApagado = c.nome;
      c.membros.forEach(membroId => {
        if (db[membroId]) delete db[membroId].cla;
      });
      delete clas[keyCla];
      salvarDb(db);
      salvarClas(clas);
      return responder('💥 O clã *' + nomeApagado + '* foi dissolvido com sucesso!');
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

    const meuCla = clas[user.cla.toLowerCase()] || Object.values(clas).find(c => c.nome.toLowerCase() === user.cla.toLowerCase() || (c.membros || []).includes(remetente));
    if (!meuCla) {
      delete user.cla;
      salvarDb(db);
      return responder('⚠️ Seu clã antigo não existe mais.');
    }

    const painel =
      '🏰 *CLÃ: ' + meuCla.nome.toUpperCase() + '*\n\n' +
      '👑 *Líder:* @' + meuCla.lider.split('@')[0] + '\n' +
      '💰 *Cofre do Clã:* *' + fmtNum(meuCla.cofre || 0) + ' 🩸*\n' +
      '👥 *Membros:* ' + meuCla.membros.length + '\n\n' +
      '👉 *' + p + 'cla doar [valor]* | *' + p + 'cla membros* | *' + p + 'cla nome [novo]* | *' + p + 'cla sair* | *' + p + 'rankcla*';

    await sock.sendMessage(from, { text: painel, mentions: [meuCla.lider] }, { quoted: msg });
    return true;
  }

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

    if (['guerra', 'guerracla', 'aceitarguerra', 'guerrear'].includes(comando)) {
    const db = lerDb(), clas = lerClas();
    const user = db[remetente];
    if (!user?.cla) return responder('❌ Você precisa pertencer a um clã!');
    const meuKey = user.cla.toLowerCase();
    const meuCla = clas[meuKey];
    if (!meuCla) return responder('❌ Clã não encontrado.');

    if (comando === 'guerra' || comando === 'guerracla') {
      if (meuCla.lider !== remetente && meuCla.sublider !== remetente) return responder('👑 Apenas o Líder ou Sub-Líder pode declarar guerra!');
      if (GUERRAS_ATIVAS.has(from)) return responder('⚔️ Já existe uma guerra ativa ou pendente neste grupo!');
      const alvoJid = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
      const alvoUser = alvoJid ? db[alvoJid] : null;
      if (!alvoUser?.cla || alvoUser.cla.toLowerCase() === meuKey) return responder('⚔️ Marque o líder de outro clã! Ex: *' + p + 'guerra @lider 50000*');
      const rivalKey = alvoUser.cla.toLowerCase();
      const claRival = clas[rivalKey];
      const valStr = args.find(a => !a.startsWith('@'));
      const aposta = parseValorAposta(valStr, meuCla.cofre || 0);
      if (!aposta || aposta < 1000 || (meuCla.cofre || 0) < aposta || (claRival.cofre || 0) < aposta) {
        return responder('💰 Ambos os clãs precisam ter pelo menos *' + fmtNum(aposta || 1000) + ' 🩸* no cofre!');
      }
      GUERRAS_ATIVAS.set(from, { fase: 'pendente', c1: meuKey, n1: meuCla.nome, c2: rivalKey, n2: claRival.nome, aposta, pts1: 0, pts2: 0, j1: [], j2: [], expira: Date.now() + 120000 });
      return sock.sendMessage(from, { text: '⚔️🔥 *DECLARAÇÃO DE GUERRA DE CLÃS!*\n\n🔴 *' + meuCla.nome + '* 🆚 🔵 *' + claRival.nome + '*\n💰 *Aposta:* *' + fmtNum(aposta) + ' 🩸* de cada cofre\n\n👉 Líder/Sub-líder de *' + claRival.nome + '* (@' + alvoJid.split('@')[0] + '), aceite com *' + p + 'aceitarguerra*!', mentions: [remetente, alvoJid] }, { quoted: msg });
    }

    const g = GUERRAS_ATIVAS.get(from);
    if (!g) return responder('ℹ️ Nenhuma guerra ativa neste grupo.');

    if (comando === 'aceitarguerra') {
      if (g.fase !== 'pendente' || meuKey !== g.c2) return responder('⚠️ Apenas o comando do clã desafiado pode aceitar!');
      if (meuCla.lider !== remetente && meuCla.sublider !== remetente) return responder('👑 Apenas Líder ou Sub-Líder pode aceitar!');
      if ((clas[g.c1]?.cofre || 0) < g.aposta || (meuCla.cofre || 0) < g.aposta) { GUERRAS_ATIVAS.delete(from); return responder('❌ Um dos clãs não tem mais saldo no cofre!'); }
      clas[g.c1].cofre -= g.aposta;
      meuCla.cofre -= g.aposta;
      salvarClas(clas);
      g.fase = 'batalha';
      g.timer = setTimeout(async () => {
        const gw = GUERRAS_ATIVAS.get(from);
        if (!gw) return;
        GUERRAS_ATIVAS.delete(from);
        const cls = lerClas();
        const winKey = gw.pts1 >= gw.pts2 ? gw.c1 : gw.c2;
        const winNome = gw.pts1 >= gw.pts2 ? gw.n1 : gw.n2;
        if (cls[winKey]) { cls[winKey].cofre = (cls[winKey].cofre || 0) + gw.aposta * 2; cls[winKey].honra = (cls[winKey].honra || 0) + 15; }
        salvarClas(cls);
        await sock.sendMessage(from, { text: '🏆⚔️ *FIM DA GUERRA DE CLÃS!!*\n\n🔴 *' + gw.n1 + ':* ' + gw.pts1 + ' pts\n🔵 *' + gw.n2 + ':* ' + gw.pts2 + ' pts\n\n👑 *VENCEDOR:* *' + winNome + '* (+*' + fmtNum(gw.aposta) + ' 🩸* no cofre)!' }).catch(() => {});
      }, 60000);
      return responder('🔥⚔️ *GUERRA INICIADA (60 SEGUNDOS)!*\nAté *3 membros* de cada clã podem lutar!\n👉 Digitem *' + p + 'guerrear* agora para rolar o *d20*!');
    }

    if (comando === 'guerrear') {
      if (g.fase !== 'batalha') return responder('⏳ A guerra ainda não foi aceita!');
      if (meuKey !== g.c1 && meuKey !== g.c2) return responder('⚠️ Seu clã não está nesta guerra!');
      const lado1 = meuKey === g.c1;
      const lista = lado1 ? g.j1 : g.j2;
      if (lista.includes(remetente)) return responder('✅ Você já atacou nesta guerra!');
      if (lista.length >= 3) return responder('⚠️ Os 3 guerreiros do seu clã já entraram!');
      lista.push(remetente);
      const d20 = crypto.randomInt(1, 21);
      const bonusBuff = (meuCla.buffAte && Date.now() < meuCla.buffAte) ? 5 : 0;
      const _pbG = bonusPetDadoGuerra(db[remetente]); const pts = d20 + (meuCla.nivel || 1) + bonusBuff + _pbG.bonus;
      if (lado1) g.pts1 += pts; else g.pts2 += pts;
      return sock.sendMessage(from, { text: '🎲⚔️ @' + remetente.split('@')[0] + ' (*' + meuCla.nome + '*) tirou *' + d20 + '* + bônus + _pbG.tag = *+' + pts + ' pts*!\n📊 *Placar:* 🔴 ' + g.n1 + ': *' + g.pts1 + '* | 🔵 ' + g.n2 + ': *' + g.pts2 + '*', mentions: [remetente] }, { quoted: msg });
    }
  }

  return false;
}

module.exports = { comandoClasAcoes };
