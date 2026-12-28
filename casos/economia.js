const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const caminhoDb = './dados/usuarios.json';

function carregarDb() {
  if (!fs.existsSync(caminhoDb)) fs.writeFileSync(caminhoDb, JSON.stringify({}));
  return JSON.parse(fs.readFileSync(caminhoDb));
}

function salvarDb(db) {
  fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2));
}

function getUsuario(db, id, nome) {
  if (!db[id]) {
    db[id] = {
      nome: nome || 'Vampiro',
      sangue: 150,
      xp: 0,
      nivel: 1,
      titulo: 'Recém-Transformado',
      titulosObtidos: [],
      entradaGrupo: Date.now(),
      vezesZerado: 0,
      vitoriasSeguidas: 0,
      jackpotsSeguidos: 0,
      derrotasSeguidas: 0,
      roubosFeitos: 0
    };
  }
  if (!db[id].titulosObtidos) db[id].titulosObtidos = [];
  if (!db[id].entradaGrupo) db[id].entradaGrupo = Date.now();
  if (nome && nome !== 'Usuário') db[id].nome = nome;
  return db[id];
}

function checarConquistas(user) {
  if (!Array.isArray(user.titulosObtidos)) user.titulosObtidos = [];
  const novas = [];
  const dar = (nome) => {
    if (!user.titulosObtidos.includes(nome)) {
      user.titulosObtidos.push(nome);
      user.titulo = nome;
      novas.push(nome);
    }
  };
  if ((user.vezesZerado || 0) >= 5) if (!user.titulosObtidos.includes('Mendigo Anêmico 🩹')) user.titulosObtidos.push('Mendigo Anêmico 🩹');
  if ((user.jackpotsSeguidos || 0) >= 7) if (!user.titulosObtidos.includes('Aposta Mortal (Hakari) 🎰')) user.titulosObtidos.push('Aposta Mortal (Hakari) 🎰');
  if ((user.vitoriasSeguidas || 0) >= 7) if (!user.titulosObtidos.includes('Mão Quente da Noite 🔥')) user.titulosObtidos.push('Mão Quente da Noite 🔥');
  if ((user.derrotasSeguidas || 0) >= 10) if (!user.titulosObtidos.includes('Amaldiçoado pelo Alho 💀')) user.titulosObtidos.push('Amaldiçoado pelo Alho 💀');
  if ((user.roubosFeitos || 0) >= 10) if (!user.titulosObtidos.includes('Mão Leve das Sombras 🥷')) user.titulosObtidos.push('Mão Leve das Sombras 🥷');
  if ((user.roubosFeitos || 0) >= 50) if (!user.titulosObtidos.includes('Rei do Submundo 🗝️')) user.titulosObtidos.push('Rei do Submundo 🗝️');
  if ((user.nivel || 1) >= 15) if (!user.titulosObtidos.includes('Caçador Lendário 🦇')) user.titulosObtidos.push('Caçador Lendário 🦇');
  if ((user.nivel || 1) >= 50) if (!user.titulosObtidos.includes('Entidade Ancestral 👁️')) user.titulosObtidos.push('Entidade Ancestral 👁️');
  if ((user.doacoesFeitas || 0) >= 5) if (!user.titulosObtidos.includes('Filantropo Noturno 🤝')) user.titulosObtidos.push('Filantropo Noturno 🤝');
  if ((user.doacoesFeitas || 0) >= 25) if (!user.titulosObtidos.includes('Mecenas Carmesim 🍷')) user.titulosObtidos.push('Mecenas Carmesim 🍷');
  if ((user.doacoesFeitas || 0) >= 100) if (!user.titulosObtidos.includes('Santo do Sangue Eterno 🕊️')) user.titulosObtidos.push('Santo do Sangue Eterno 🕊️');
  if ((user.titulosObtidos || []).length >= 5) if (!user.titulosObtidos.includes('Colecionador de Relíquias 🏺')) user.titulosObtidos.push('Colecionador de Relíquias 🏺');
  if ((user.titulosObtidos || []).length >= 12) if (!user.titulosObtidos.includes('Arquivista Imortal 📜')) user.titulosObtidos.push('Arquivista Imortal 📜');
  if ((user.titulosObtidos || []).length >= 15) if (!user.titulosObtidos.includes('Colecionador Supremo 🏺')) user.titulosObtidos.push('Colecionador Supremo 🏺');
  if ((user.sangue || 0) >= 100000000) if (!user.titulosObtidos.includes('Mão de Midas ✨')) user.titulosObtidos.push('Mão de Midas ✨');
  if ((user.titulosObtidos || []).length >= 15) if (!user.titulosObtidos.includes('Colecionador Supremo 🏺')) user.titulosObtidos.push('Colecionador Supremo 🏺');
  if ((user.sangue || 0) >= 100000000) if (!user.titulosObtidos.includes('Mão de Midas ✨')) user.titulosObtidos.push('Mão de Midas ✨');
  if ((user.duelosVencidos || 0) >= 5) if (!user.titulosObtidos.includes('Carrasco da Cripta ⚔️')) user.titulosObtidos.push('Carrasco da Cripta ⚔️');
  if ((user.duelosVencidos || 0) >= 25) if (!user.titulosObtidos.includes('Senhor da Arena 🩸')) user.titulosObtidos.push('Senhor da Arena 🩸');
  if ((user.sangue || 0) >= 100000) if (!user.titulosObtidos.includes('Milionário das Trevas 💰')) user.titulosObtidos.push('Milionário das Trevas 💰');
  if ((user.selamentosFeitos || 0) >= 15) if (!user.titulosObtidos.includes('Exorcista Implacável ✝️')) user.titulosObtidos.push('Exorcista Implacável ✝️');
  if ((user.libertacoesFeitas || 0) >= 5) if (!user.titulosObtidos.includes('Salvador das Trevas 💧')) user.titulosObtidos.push('Salvador das Trevas 💧');
  if ((user.rrSobrevividas || 0) >= 5) if (!user.titulosObtidos.includes('Sobrevivente da Roleta 🔫')) user.titulosObtidos.push('Sobrevivente da Roleta 🔫');

  return novas.length > 0 ? '\n\n🏆 *TÍTULO SECRETO DESBLOQUEADO:* ' + novas.join(', ') + '!' : '';
}

async function comandosEconomia(sock, msg, comando, args, texto, from, remetente, nomeUsuario, responder, reagir) {
  const db = carregarDb();
  const user = getUsuario(db, remetente, nomeUsuario);
  const _multCoroa = 1 + (Math.min(5, user.coroas || 0) * 0.20);
  user.xp += Math.round(10 * _multCoroa);
  if (user.xp >= user.nivel * 100) {
    user.nivel += 1;
    user.xp = 0;
  }
  const avisoNivel = checarConquistas(user);
  salvarDb(db);

  if (['caçar', 'cacar', 'trabalhar', 'apostar', 'roubar'].includes(comando) && user.seladoAte && Date.now() < user.seladoAte) {
    const s = Math.ceil((user.seladoAte - Date.now()) / 1000);
    await reagir('✝️');
    return responder('✝️ *VOCÊ ESTÁ SELADO POR UMA CRUZ!* Aguarde *' + s + 's* para usar este comando.');
  }

  switch (comando) {
        case 'perfil': {
      await reagir('🧛');
      const f = (n) => Number(n || 0).toLocaleString('pt-BR');
      const eqP = Array.isArray(user.petsEquipados) && user.petsEquipados.length ? user.petsEquipados.map(x => x.nome + ' (Nv.' + x.nivel + ')').join(', ') : 'Nenhum';
      await responder(
        '╔══「 🧛 *PERFIL VAMPÍRICO* 」══╗\n' +
        '║ 👤 *Nome:* ' + user.nome + '\n' +
        '║ 🎖️ *Título:* _' + (user.titulo || 'Recém-Transformado') + '_\n' +
        '║ ⭐ *Nível:* *' + user.nivel + '* (' + user.xp + '/' + (user.nivel * 100) + ' XP)\n' +
        '╚════════════════════════╝\n\n' +
        '💰 *PATRIMÔNIO*\n' +
        '• 👛 Carteira: *' + f(user.sangue) + ' 🩸*\n' +
        '• 🔐 Cofre: *' + f(user.cofrePessoal) + ' 🩸*\n' +
        '• 🏦 Investido: *' + f(user.investido) + ' 🩸*\n\n' +
        '⚔️ *CLÃ, PETS & COMBATE*\n' +
        '• 🏰 Clã: *' + (user.cla || 'Sem clã') + '* | 💍 Cônjuge: ' + (user.conjuge ? 'Casado(a)' : 'Solteiro(a)') + '\n' +
        '• 🐾 Familiar: ' + eqP + '\n' +
        '• 🏆 Vitórias PvP: *' + (user.vitoriasPvp || 0) + '* | 👑 Coroas: *' + Math.min(5, user.coroas || 0) + '/5*\n\n' +
        '🎰 *CASSINO*\n' +
        '• 🎯 Apostas: ' + (user.totalApostas || 0) + ' | 🎰 Jackpots: ' + (user.totalJackpots || 0) + '\n' +
        '• 🔥 Recorde Vitórias: ' + (user.maxVitoriasSeguidas || user.vitoriasSeguidas || 0) + 'x | 💀 Derrotas: ' + (user.maxDerrotasSeguidas || user.derrotasSeguidas || 0) + 'x' + avisoNivel
      );
      return true;
    }

    case 'diario':
    case 'daily':
      if (Date.now() - (user.ultimoDiario || 0) < 43200000) return responder('⏳ Você já pegou sua oferenda! Volte mais tarde.');
      await reagir('🧄');
      user.sangue += 300;
      user.ultimoDiario = Date.now();
      salvarDb(db);
      await responder('🩸 *OFERENDA RECEBIDA!* Ganhou *+300 🩸*!\nSaldo: *' + user.sangue + ' 🩸*' + avisoNivel);
      return true;

    
        case 'caçar':
    case 'cacar':
    case 'trabalhar': {
      const eq = Array.isArray(user.petsEquipados) ? user.petsEquipados : [];
      const { lerCfgRapido } = require("./cache_db"); const _cE = lerCfgRapido(); const _stE = remetente.includes(config.numeroDono) || remetente.includes(config.lidDono) || (_cE.subdonos || []).includes(remetente); const cdBase = _stE ? 15000 : (eq.some(x => x.id === 'gargula') ? 600000 : 900000);
      if (Date.now() - (user.ultimoTrabalho || 0) < cdBase) {
        const _msR = cdBase - (Date.now() - user.ultimoTrabalho); const _tR = _msR < 60000 ? Math.ceil(_msR / 1000) + " seg" : Math.ceil(_msR / 60000) + " min"; return responder("⏳ Aguarde *" + _tR + "* antes de caçar novamente!");
      }
      await reagir('🦇');
      const nv = user.nivel || 1;
      const base = crypto.randomInt(300, 700) + (Math.min(100, nv) * crypto.randomInt(90, 180));
      let mult = 1;
      const tags = [];
      if ((user.chicotes || 0) > 0) { user.chicotes -= 1; mult += 0.50; tags.push('🪢 Chicote +50%'); }
      if (user.conjuge) { mult += 0.15; tags.push('💍 Aliança +15%'); }
      if (user.profissao === '2') { mult += 0.25; tags.push('🏺 Caçador +25%'); }
      if (eq.some(x => x.id === 'pantera')) { mult += 0.15; tags.push('🐆 Pantera +15%'); }
      if (user.debuffPunicaoAte && Date.now() < user.debuffPunicaoAte) { mult *= 0.5; tags.push("⚖️ Debuff Punição -50%"); }
      const ganho = Math.floor(base * mult);
      user.sangue += ganho;
      user.ultimoTrabalho = Date.now();
      salvarDb(db);
      await responder('🦇 *CAÇADA NOTURNA (Nv.' + nv + ')*\n🩸 Você caçou e coletou *+' + ganho.toLocaleString('pt-BR') + ' 🩸*!' + (tags.length ? '\n✨ _' + tags.join(' • ') + '_' : '') + '\n💰 Saldo: *' + user.sangue.toLocaleString('pt-BR') + ' 🩸*' + avisoNivel);
      return true;
    }

    case 'apostar':
      const valor = parseInt(args[0]);
      if (!valor || valor <= 0 || valor > user.sangue) return responder('❌ Digite um valor válido até seu saldo (*' + user.sangue + ' 🩸*).');
      await reagir('🧄');
      const sorte = crypto.randomInt(1, 101);
      if (sorte <= 10) {
        const lucro = valor * 6;
        user.sangue += lucro;
        user.derrotasSeguidas = 0;
        user.vitoriasApostas = (user.vitoriasApostas || 0) + 1;
        if (user.vitoriasApostas >= 50) if (!user.titulosObtidos.includes('Magnata das Apostas 🎲')) user.titulosObtidos.push('Magnata das Apostas 🎲');
        user.vitoriasSeguidas = (user.vitoriasSeguidas || 0) + 1;
        user.jackpotsSeguidos = (user.jackpotsSeguidos || 0) + 1;
        user.derrotasSeguidas = 0;
        const msgConq = checarConquistas(user);
        salvarDb(db);
        await responder('🔥 *JACKPOT CARMESIM (7x)!* (Sorte: ' + sorte + '/100)\nGanhou *+' + lucro + ' 🩸*! (Jackpots seguidos: ' + user.jackpotsSeguidos + 'x)\nSaldo: *' + user.sangue + ' 🩸*' + msgConq);
      } else if (sorte <= 60) {
        user.sangue += valor;
        user.vitoriasSeguidas = (user.vitoriasSeguidas || 0) + 1;
        user.jackpotsSeguidos = 0;
        user.derrotasSeguidas = 0;
        const msgConq = checarConquistas(user);
        salvarDb(db);
        await responder('🎰 *VENCEU (2x)!* (Sorte: ' + sorte + '/100)\nGanhou *+' + valor + ' 🩸*! (Vitórias seguidas: ' + user.vitoriasSeguidas + 'x)\nSaldo: *' + user.sangue + ' 🩸*' + msgConq);
      } else {
        user.sangue -= valor;
        user.derrotasSeguidas = (user.derrotasSeguidas || 0) + 1;
        if (user.derrotasSeguidas >= 20) if (!user.titulosObtidos.includes('Bobo da Corte 🤡')) user.titulosObtidos.push('Bobo da Corte 🤡');
        user.vitoriasSeguidas = 0;
        user.jackpotsSeguidos = 0;
        user.derrotasSeguidas = (user.derrotasSeguidas || 0) + 1;
        if (user.sangue === 0) user.vezesZerado = (user.vezesZerado || 0) + 1;
        const msgConq = checarConquistas(user);
        salvarDb(db);
        await responder('💀 *PERDEU!* (Sorte: ' + sorte + '/100)\nPerdeu *-' + valor + ' 🩸* (Derrotas seguidas: ' + user.derrotasSeguidas + 'x).\nSaldo: *' + user.sangue + ' 🩸*' + msgConq);
      }
      return true;

    case 'roubar':
      const ctx = msg.message?.extendedTextMessage?.contextInfo;
      const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;
      if (!alvo || alvo === remetente) return responder('❌ Marque ou responda alguém registrado para roubar!');
      if (user.sangue < 35) return responder('❌ Precisa ter pelo menos *35 🩸* para cobrir a multa!');
      if (Date.now() - (user.ultimoRoubo || 0) < 120000) return responder('⏳ Espere 2 minutos antes de tentar outro roubo!');
      const vitima = db[alvo];
      if (!vitima || vitima.nome === 'Alvo') return responder('🩸 Essa pessoa ainda não possui perfil no bot.');
      if (vitima.escudo > 0) {
        vitima.escudo -= 1;
        user.ultimoRoubo = Date.now();
        salvarDb(db);
        await reagir('🧄');
        return responder('🧄 *BLOQUEADO!* Essa vítima tinha um *Amuleto de Alho*!');
      }
      if (vitima.sangue < 30) return responder('🩸 Essa vítima está seca (menos de 30 🩸).');
      await reagir('🧄');
      user.ultimoRoubo = Date.now();
      let chanceRoubo = 45;
      let usouCapa = '';
      if ((user.capas || 0) > 0) {
        user.capas -= 1;
        chanceRoubo = 80;
        usouCapa = '\n🧥 _(Capa das Sombras usada: chance subiu para 80%!)_';
      }
      if (crypto.randomInt(1, 101) <= chanceRoubo) {
        const roubado = Math.min(vitima.sangue, crypto.randomInt(25, 90));
        vitima.sangue -= roubado;
        user.sangue += roubado;
        if (roubado >= 50000) if (!user.titulosObtidos.includes('Ladrão Fantasma 🎭')) user.titulosObtidos.push('Ladrão Fantasma 🎭');
        user.roubosFeitos = (user.roubosFeitos || 0) + 1;
        const msgConq = checarConquistas(user);
        salvarDb(db);
        await sock.sendMessage(from, { text: '🥷 *ROUBO BEM-SUCEDIDO!* Sugou *' + roubado + ' 🩸* de @' + alvo.split('@')[0] + '!' + usouCapa + msgConq, mentions: [alvo] }, { quoted: msg }); // capa
      } else {
        user.sangue -= 35;
        if (user.sangue === 0) user.vezesZerado = (user.vezesZerado || 0) + 1;
        const msgConq = checarConquistas(user);
        salvarDb(db);
        await responder('🚨 *PEGO NO FLAGRA!* Perdeu *-35 🩸*!' + msgConq);
      }
      return true;

    case 'rank':
    case 'top':
      await reagir('🧄');
      const lista = Object.entries(db).filter(([id, d]) => d.nome && d.nome !== 'Alvo').sort((a, b) => b[1].sangue - a[1].sangue).slice(0, 5);
      const medalhas = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
      let txtRank = '🏆 *RANKING DOS VAMPIROS (TOP 5)*\n\n';
      lista.forEach(([id, dados], i) => {
        const qtd = Number(dados.sangue || 0).toLocaleString('pt-BR');
        const tit = dados.titulo ? ' _[' + dados.titulo + ']_' : '';
        txtRank += medalhas[i] + ' *' + dados.nome + '*' + tit + '\n   🩸 *' + qtd + '* | ⭐ Nv. ' + (dados.nivel || 1) + '\n\n';
      });
      await responder(txtRank);
      return true;

    default:
      return false;
  }
}

module.exports = { comandosEconomia, checarConquistas };
