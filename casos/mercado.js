const fs = require('fs');
const config = require('../config');
const { lerConfig, salvarConfig } = require('./sistema');
const caminhoDb = './dados/usuarios.json';

function lerDb() {
  if (!fs.existsSync(caminhoDb)) fs.writeFileSync(caminhoDb, JSON.stringify({}));
  return JSON.parse(fs.readFileSync(caminhoDb));
}

function salvarDb(db) {
  fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2));
}

const listaTitulos = {
  '9': { nome: 'Vampiro Nobre 🧛', preco: 500 },
  '10': { nome: 'Lorde das Trevas ⚰️', preco: 1200 },
  '11': { nome: 'Conde Carmesim 🍷', preco: 2500 },
  '12': { nome: 'Soberano da Noite 🦇', preco: 5000 },
  '13': { nome: 'Imortal Ancestral 👑', preco: 10000 },
  '14': { nome: 'Duque do Eclipse 🌑', preco: 25000 },
  '15': { nome: 'Imperador Abissal 🔱', preco: 75000 },
  '16': { nome: 'Arquiduque Carmesim 🩸', preco: 150000 },
  '17': { nome: 'Magnata do Sangue 💎', preco: 500000, unico: true },
  '18': { nome: 'Bilionário da Noite 🏦', preco: 1000000 },
  '19': { nome: 'Usurpador Falido 🤡', preco: 4156393221, secreto: true },
  '20': { nome: 'Mendigo Anêmico 🩹', preco: 0, secreto: true },
  '21': { nome: 'Aposta Mortal (Hakari) 🎰', preco: 0, secreto: true },
  '22': { nome: 'Mão Quente da Noite 🔥', preco: 0, secreto: true },
  '23': { nome: 'Amaldiçoado pelo Alho 💀', preco: 0, secreto: true },
  '24': { nome: 'Mão Leve das Sombras 🥷', preco: 0, secreto: true },
  '25': { nome: 'Rei do Submundo 🗝️', preco: 0, secreto: true },
  '26': { nome: 'Caçador Lendário 🦇', preco: 0, secreto: true },
  '27': { nome: 'Entidade Ancestral 👁️', preco: 0, secreto: true },
  '28': { nome: 'Filantropo Noturno 🤝', preco: 0, secreto: true },
  '29': { nome: 'Mecenas Carmesim 🍷', preco: 0, secreto: true },
  '30': { nome: 'Santo do Sangue Eterno 🕊️', preco: 0, secreto: true },
  '31': { nome: 'Colecionador de Relíquias 🏺', preco: 0, secreto: true },
  '32': { nome: 'Arquivista Imortal 📜', preco: 0, secreto: true },
  '33': { nome: 'Carrasco da Cripta ⚔️', preco: 0, secreto: true },
  '34': { nome: 'Senhor da Arena 🩸', preco: 0, secreto: true },
  '35': { nome: 'Milionário das Trevas 💰', preco: 0, secreto: true },
  '36': { nome: 'Poliglota Imortal 🦉', preco: 0, secreto: true },
  '37': { nome: 'Exorcista Implacável ✝️', preco: 0, secreto: true },
  '38': { nome: 'Salvador das Trevas 💧', preco: 0, secreto: true },
  '39': { nome: 'Sobrevivente da Roleta 🔫', preco: 0, secreto: true }
};

async function comandosMercado(sock, msg, comando, args, texto, from, remetente, nomeUsuario, responder, reagir) {
  if (!['mercado', 'loja', 'comprar', 'equipar', 'titulos', 'bolsa', 'mochila'].includes(comando)) return false;

  const db = lerDb();
  const cfg = lerConfig();
  if (!db[remetente]) db[remetente] = { nome: nomeUsuario, sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const user = db[remetente];
  if (!Array.isArray(user.titulosObtidos)) user.titulosObtidos = [];
  const p = config.prefixo;

  if (comando === 'bolsa' || comando === 'mochila') {
    await reagir('🎒');
    return responder(
      '🎒 *SUA BOLSA DE ITENS*\n\n' +
      '🛡️ *Amuleto de Alho:* ' + (user.escudo || 0) + '\n' +
      '✝️ *Cruz Consagrada (10m):* ' + (user.cruzes || 0) + '\n' +
      '⚜️ *Crucifixo de Ouro (30m):* ' + (user.crucifixos || 0) + '\n' +
      '💧 *Água Benta (Purifica selo):* ' + (user.aguasBentas || 0) + '\n' +
      '🧥 *Capa das Sombras:* ' + (user.capas || 0) + '\n\n' +
      '👉 Use *' + p + 'daritem @u [item] [qtd]* para presentear alguém!'
    );
  }

  if (comando === 'comprar' && user.seladoAte && Date.now() < user.seladoAte) {
    const segs = Math.ceil((user.seladoAte - Date.now()) / 1000);
    await reagir('✝️');
    return responder('✝️ *VOCÊ ESTÁ SELADO!* Aguarde *' + segs + 's* ou peça para alguém usar *' + p + 'libertar @você*!');
  }

  if (comando === 'mercado' || comando === 'loja' || comando === 'titulos') {
    await reagir('🧄');
    let txtTitulos = '';
    for (const [num, info] of Object.entries(listaTitulos)) {
      const tem = user.titulosObtidos.includes(info.nome);
      if (info.secreto && !tem) continue;
      if (info.unico && cfg.magnataVendido && !tem) continue;
      const equipado = user.titulo === info.nome;
      const tagUnico = info.unico ? ' *[ÚNICO]*' : '';
      const status = equipado ? '✅ *(Equipado)*' : (tem ? '📦 *(' + p + 'equipar ' + num + ')*' : '— ' + info.preco.toLocaleString('pt-BR') + ' 🩸');
      txtTitulos += '*' + num + '.* *' + info.nome + '*' + tagUnico + ' ' + status + '\n';
    }

    const vitrine = '╔══════════════════════╗\n' +
      '║  🩸 *EMPÓRIO CARMESIM* 🦇\n' +
      '╚══════════════════════╝\n\n' +
      '💰 *Saldo:* ' + user.sangue.toLocaleString('pt-BR') + ' 🩸 | 🎖️ *' + (user.titulo || 'Recém-Transformado') + '*\n\n' +
      '🧪 *ITENS & RELÍQUIAS*\n' +
      '*1.* *Amuleto de Alho 🛡️* — 150 🩸 (Tem: ' + (user.escudo || 0) + ')\n' +
      '*2.* *Elixir Carmesim ⚡* (+250 XP) — 200 🩸\n' +
      '*3.* *Cruz Consagrada ✝️* (+10m selo) — 350 🩸 (Tem: ' + (user.cruzes || 0) + ')\n' +
      '*4.* *Capa das Sombras 🧥* (80% roubo) — 400 🩸 (Tem: ' + (user.capas || 0) + ')\n' +
      '*5.* *Cálice Antigo 🍷* (+600 XP) — 450 🩸\n' +
      '*6.* *Baú Amaldiçoado 📦* (Surpresa) — 600 🩸\n' +
      '*7.* *Crucifixo de Ouro ⚜️* (+30m selo) — 1.200 🩸 (Tem: ' + (user.crucifixos || 0) + ')\n' +
      '*8.* *Água Benta 💧* (*' + p + 'curar* / *' + p + 'libertar*) — 600 🩸 (Tem: ' + (user.aguasBentas || 0) + ')\n\n' +
      '👑 *TÍTULOS*\n' + txtTitulos + '\n' +
      '👉 *' + p + 'comprar [nº] [qtd]* | *' + p + 'equipar [nº]* | *' + p + 'bolsa*';
    await responder(vitrine);
    return true;
  }

  if (comando === 'equipar') {
    const num = String(args[0] || '').replace(/[^0-9]/g, '');
    const escolha = listaTitulos[num];
    if (!num || !escolha) return responder('❌ Número inválido! Veja em *' + p + 'titulos*.');
    if (!user.titulosObtidos.includes(escolha.nome)) return responder('🔒 Você ainda não desbloqueou *' + escolha.nome + '*.');
    user.titulo = escolha.nome;
    salvarDb(db);
    await reagir('🧄');
    return responder('🎖️ Título *' + escolha.nome + '* equipado!');
  }

  if (comando === 'comprar') {
    const item = String(args[0] || '').replace(/[^0-9]/g, '');
    const qtd = Math.min(50, Math.max(1, parseInt(args[1]) || 1));
    const cobrar = (unit) => {
      const tot = unit * qtd;
      if (user.sangue < tot) { responder('🩸 Sangue insuficiente (*' + tot + ' 🩸*).'); return false; }
      user.sangue -= tot;
      return true;
    };

    if (item === '1' && cobrar(150)) { user.escudo = (user.escudo || 0) + qtd; salvarDb(db); return responder('🛡️ Comprou *' + qtd + 'x Amuleto(s) de Alho*!'); }
    if (item === '2' && cobrar(200)) { user.xp += 250 * qtd; while (user.xp >= user.nivel * 100) { user.xp -= user.nivel * 100; user.nivel += 1; } salvarDb(db); return responder('⚡ Subiu para o *Nível ' + user.nivel + '*!'); }
    if (item === '3' && cobrar(350)) { user.cruzes = (user.cruzes || 0) + qtd; salvarDb(db); return responder('✝️ Comprou *' + qtd + 'x Cruz(es) Consagrada(s)*!'); }
    if (item === '4' && cobrar(400)) { user.capas = (user.capas || 0) + qtd; salvarDb(db); return responder('🧥 Comprou *' + qtd + 'x Capa(s) das Sombras*!'); }
    if (item === '5' && cobrar(450)) { user.xp += 600 * qtd; while (user.xp >= user.nivel * 100) { user.xp -= user.nivel * 100; user.nivel += 1; } salvarDb(db); return responder('🍷 Subiu para o *Nível ' + user.nivel + '*!'); }
    if (item === '6' && cobrar(600)) { let g = 0; for (let i = 0; i < qtd; i++) g += Math.floor(Math.random() * 1400) + 150; user.sangue += g; salvarDb(db); return responder('📦 Achou *+' + g + ' 🩸*!'); }
    if (item === '7' && cobrar(1200)) { user.crucifixos = (user.crucifixos || 0) + qtd; salvarDb(db); return responder('⚜️ Comprou *' + qtd + 'x Crucifixo(s) de Ouro*! Use *' + p + 'crucifixo @u*.'); }
    if (item === '8' && cobrar(600)) { user.aguasBentas = (user.aguasBentas || 0) + qtd; salvarDb(db); return responder('💧 Comprou *' + qtd + 'x Água(s) Benta(s)*! Use *' + p + 'curar* ou *' + p + 'libertar @u*.'); }

    const tit = listaTitulos[item];
    if (tit && !tit.secreto) {
      if (tit.unico && cfg.magnataVendido) return responder('🚫 Título único já reivindicado!');
      if (user.titulosObtidos.includes(tit.nome)) return responder('📦 Já obtido! Use *' + p + 'equipar ' + item + '*.');
      if (user.sangue < tit.preco) return responder('🩸 Sangue insuficiente (' + tit.preco + ' 🩸).');
      user.sangue -= tit.preco;
      user.titulosObtidos.push(tit.nome);
      user.titulo = tit.nome;
      if (tit.unico) { cfg.magnataVendido = true; salvarConfig(cfg); }
      salvarDb(db);
      return responder('👑 Adquiriu e equipou *' + tit.nome + '*!');
    }
    return responder('❌ Item inválido. Veja *' + p + 'mercado*.');
  }
  return false;
}

module.exports = { comandosMercado };
