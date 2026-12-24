const { ehDonoOuBot } = require('./parser_apostas');
const _estPath = './dados/estoque_loja.json';
function lerEstoqueGlobal() {
  if (!fs.existsSync(_estPath)) return { cruz: 7, crucifixo: 5, terco: 4, tomo: 6, espelho: 5, biblia: 8, escudo: 6, trevo: 7, ampulheta: 4, pentagrama: 3 };
  return JSON.parse(fs.readFileSync(_estPath, 'utf8'));
}
function salvarEstoqueGlobal(e) { fs.writeFileSync(_estPath, JSON.stringify(e, null, 2)); }

const fs = require('fs');
const config = require('../config');
const { lerConfig, salvarConfig } = require('./sistema');
const { getRotacaoAtual } = require('./loja_dados');
const { listaTitulos } = require('./loja_titulos');
const caminhoDb = './dados/usuarios.json';

function lerDb() {
  if (!fs.existsSync(caminhoDb)) fs.writeFileSync(caminhoDb, JSON.stringify({}));
  return JSON.parse(fs.readFileSync(caminhoDb));
}
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

async function comandosMercado(sock, msg, comando, args, texto, from, remetente, nomeUsuario, responder, reagir) {
  if (comando === 'reabastecer') {
    if (!ehDonoOuBot(msg, remetente)) return responder(_headerEst + ('🔱 Apenas o Dono pode reabastecer a loja!'));
    const est = lerEstoqueGlobal();
    for (const k of Object.keys(est)) {
      est[k] = crypto.randomInt(3, 11);
    }
    salvarEstoqueGlobal(est);
    const resumo = Object.entries(est).map(([k, v]) => '• *' + k.toUpperCase() + ':* ' + v + '/10').join('\n');
    return responder('📦✨ *LOJA GLOBAL REABASTECIDA (0 a 10)!*\n\n' + resumo);
  }

  if (!['mercado', 'loja', 'comprar', 'equipar', 'titulos', 'mochila', 'inventario'].includes(comando)) return false;

  const db = lerDb();
  const cfg = lerConfig();
  if (!db[remetente]) db[remetente] = { nome: nomeUsuario, sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const user = db[remetente];
  if (!Array.isArray(user.titulosObtidos)) user.titulosObtidos = [];
  if (user.titulosObtidos.includes('Usurpador Falido 🤡')) {
    user.titulosObtidos = user.titulosObtidos.map(t => t === 'Usurpador Falido 🤡' ? 'Usurpador Imortal 👑⚔️' : t);
    if (user.titulo === 'Usurpador Falido 🤡') user.titulo = 'Usurpador Imortal 👑⚔️';
    salvarDb(db);
  }
  const p = config.prefixo;
  const rot = getRotacaoAtual(user.offsetLoja || 0);

  if (comando === 'mochila' || comando === 'inventario') {
    await reagir('🎒');
    return responder(
      '🎒 *SUA BOLSA DE RELÍQUIAS*\n\n' +
      '🛡️ *Amuleto de Alho:* ' + (user.escudo || 0) + ' | 🧥 *Capa Sombras:* ' + (user.capas || 0) + '\n' +
      '✝️ *Cruz (10m):* ' + (user.cruzes || 0) + ' | ⚜️ *Crucifixo (30m):* ' + (user.crucifixos || 0) + '\n' +
      '💧 *Água Benta (*' + p + 'libertar @u):* ' + (user.aguasBentas || 0) + '\n' +
      '🪢 *Chicote:* ' + (user.chicotes || 0) + ' | 📕 *Bíblia:* ' + (user.biblias || 0) + ' | 🍀 *Trevo:* ' + (user.trevos || 0) + '\n' +
      '👑 *Coroa Vazia:* ' + (user.coroas || 0) + '/5 | 🗿 *Máscara:* ' + (user.mascaras || 0) + ' | 📜 *Pacto:* ' + (user.pactos || 0) + '\n' +
      '📘 *Tomo (*' + p + 'tomo):* ' + (user.tomos || 0) + ' | 💍 *Anel:* ' + (user.aneis || 0) + ' | 🕯️ *Candelabro:* ' + (user.candelabros || 0) + '\n' +
      '🪃 *Lâmina:* ' + (user.laminas || 0) + ' | 🧪 *Elixir Imortal:* ' + (user.elixires || 0)
    );
  }

  if (comando === 'comprar' && user.seladoAte && Date.now() < user.seladoAte) {
    const segs = Math.ceil((user.seladoAte - Date.now()) / 1000);
    return responder('✝️ *VOCÊ ESTÁ SELADO!* Aguarde *' + segs + 's* ou peça *' + p + 'libertar @você*!');
  }

  if (comando === 'mercado' || comando === 'loja' || comando === 'titulos') {
    await reagir('🧄');
    let txtRot = '';
    for (const r of rot.itens) {
      const comp = user.rotacaoCompra?.[rot.janela]?.[r.id] || 0;
      const rest = Math.max(0, r.limiteRotacao - comp);
      const stEst = r.limiteRotacao === 0 ? '❌ *ESGOTADO (0)*' : '_(Estoque: ' + rest + '/' + r.limiteRotacao + ')_';
      txtRot += '*' + r.id + '.* *' + r.nome + '* — ' + r.preco.toLocaleString('pt-BR') + ' 🩸 ' + stEst + '\n   ↳ ' + r.desc + '\n';
    }

    let txtTitulos = '';
    for (const [num, info] of Object.entries(listaTitulos)) {
      const tem = user.titulosObtidos.includes(info.nome);
      if (info.secreto && !tem) continue;
      if (info.unico && (cfg.unicosVendidos?.[info.nome] || (info.nome.includes('Magnata') && cfg.magnataVendido)) && !tem) continue;
      const equipado = user.titulo === info.nome;
      const tagUnico = info.unico ? ' *[ÚNICO]*' : '';
      const status = equipado ? '✅ *(Equipado)*' : (tem ? '📦 *(' + p + 'equipar ' + num + ')*' : '— ' + info.preco.toLocaleString('pt-BR') + ' 🩸');
      txtTitulos += '*' + num + '.* *' + info.nome + '*' + tagUnico + ' ' + status + '\n';
    }

    return responder(
      '╔══════════════════════╗\n║  🩸 *EMPÓRIO CARMESIM* 🦇\n╚══════════════════════╝\n\n' +
      '💰 *Saldo:* ' + (user.sangue || 0).toLocaleString('pt-BR') + ' 🩸 | 🎖️ *' + (user.titulo || 'Recém-Transformado') + '*\n\n' +
      '🧪 *ITENS FIXOS*\n' +
      '*1.* *Amuleto de Alho 🛡️* — 150 🩸 (Tem: ' + (user.escudo || 0) + ')\n' +
      '*2.* *Cruz Consagrada ✝️* (+10m selo) — 350 🩸 (Tem: ' + (user.cruzes || 0) + ')\n' +
      '*3.* *Capa das Sombras 🧥* (+roubo) — 400 🩸 (Tem: ' + (user.capas || 0) + ')\n' +
      '*4.* *Crucifixo de Ouro ⚜️* (+30m selo) — 1.200 🩸 (Tem: ' + (user.crucifixos || 0) + ')\n' +
      '*5.* *Água Benta 💧* (*' + p + 'libertar @u*) — 600 🩸 (Tem: ' + (user.aguasBentas || 0) + ')\n\n' +
      '⏳ *RELÍQUIAS ROTATIVAS* _(Troca em ' + rot.minsRest + ' min)_\n' + txtRot + '\n' +
      '👑 *TÍTULOS*\n' + txtTitulos + '\n' +
      '👉 *' + p + 'comprar [nº] [qtd]* | *' + p + 'equipar [nº ou nome]* | *' + p + 'mochila*'
    );
  }

  if (comando === 'equipar') {
    const rawArg = (texto || args.join(' ') || '').trim();
    const num = rawArg.replace(/[^0-9]/g, '');
    let escolha = num ? listaTitulos[num] : null;
    if (!escolha && rawArg) escolha = Object.values(listaTitulos).find(t => t.nome.toLowerCase().includes(rawArg.toLowerCase()));
    if (!escolha) return responder('❌ Título não encontrado! Veja em *' + p + 'titulos*.');
    if (!user.titulosObtidos.includes(escolha.nome)) return responder('🔒 Título ainda bloqueado.');
    user.titulo = escolha.nome;
    salvarDb(db);
    return responder('🎖️ Título *' + escolha.nome + '* equipado!');
  }

  if (comando === 'comprar') {
    const _estC = lerEstoqueGlobal();
    const _itemReq = String(args[0] || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (_itemReq && Object.prototype.hasOwnProperty.call(_estC, _itemReq)) {
      if ((_estC[_itemReq] || 0) <= 0) {
        return responder('❌ *ESGOTADO NO SERVIDOR (0/10)!* Outro jogador comprou a última unidade de *' + _itemReq.toUpperCase() + '*. Aguarde o Dono reabastecer (*' + config.prefixo + 'reabastecer*)!');
      }
    }
    const item = String(args[0] || '').replace(/[^0-9]/g, '');
    const qtd = Math.min(200, Math.max(1, parseInt(args[1]) || 1));
    const cobrar = (unit) => {
      const tot = unit * qtd;
      if ((user.sangue || 0) < tot) { responder('🩸 Sangue insuficiente (*' + tot.toLocaleString('pt-BR') + ' 🩸*).'); return false; }
      user.sangue -= tot;
      return true;
    };

    if (item === '1' && cobrar(150)) { user.escudo = (user.escudo || 0) + qtd; salvarDb(db); return responder('🛡️ Comprou *' + qtd + 'x Amuleto(s) de Alho*!'); }
    if (item === '2' && cobrar(350)) { user.cruzes = (user.cruzes || 0) + qtd; salvarDb(db); return responder('✝️ Comprou *' + qtd + 'x Cruz(es) Consagrada(s)*!'); }
    if (item === '3' && cobrar(400)) { user.capas = (user.capas || 0) + qtd; salvarDb(db); return responder('🧥 Comprou *' + qtd + 'x Capa(s) das Sombras*!'); }
    if (item === '4' && cobrar(1200)) { user.crucifixos = (user.crucifixos || 0) + qtd; salvarDb(db); return responder('⚜️ Comprou *' + qtd + 'x Crucifixo(s) de Ouro*!'); }
    if (item === '5' && cobrar(600)) { user.aguasBentas = (user.aguasBentas || 0) + qtd; salvarDb(db); return responder('💧 Comprou *' + qtd + 'x Água(s) Benta(s)*! Use *' + p + 'libertar @u*.'); }

    const itemRot = rot.itens.find(r => r.id === item);
    if (itemRot) {
      if (!user.rotacaoCompra) user.rotacaoCompra = {};
      if (!user.rotacaoCompra[rot.janela]) user.rotacaoCompra[rot.janela] = {};
      const jaComprou = user.rotacaoCompra[rot.janela][itemRot.id] || 0;
      if (jaComprou + qtd > itemRot.limiteRotacao) {
        return responder('⏳ Estoque insuficiente nesta rotação! Restam *' + Math.max(0, itemRot.limiteRotacao - jaComprou) + '* unidades.');
      }
      if (itemRot.id === '9' && (user.coroas || 0) + qtd > 5) return responder('👑 Máximo de *5 Coroas Vazias*!');
      if (cobrar(itemRot.preco)) {
        user[itemRot.campo] = (user[itemRot.campo] || 0) + (itemRot.add * qtd);
        user.rotacaoCompra[rot.janela][itemRot.id] = jaComprou + qtd;
        salvarDb(db);
        return responder('✨ Comprou *' + qtd + 'x ' + itemRot.nome + '*! (' + itemRot.desc + ')');
      }
      return true;
    }

    const tit = listaTitulos[item];
    if (tit && !tit.secreto) {
      if (user.titulosObtidos.includes(tit.nome)) return responder('📦 Já obtido! Use *' + p + 'equipar ' + item + '*.');
      if (tit.unico && (cfg.unicosVendidos?.[tit.nome] || (tit.nome.includes('Magnata') && cfg.magnataVendido))) return responder('❌ Título único já reivindicado!');
      if ((user.sangue || 0) < tit.preco) return responder('🩸 Faltam *' + (tit.preco - (user.sangue || 0)).toLocaleString('pt-BR') + ' 🩸*.');
      user.sangue -= tit.preco;
      user.titulosObtidos.push(tit.nome);
      user.titulo = tit.nome;
      if (tit.unico) { if (!cfg.unicosVendidos) cfg.unicosVendidos = {}; cfg.unicosVendidos[tit.nome] = true; if (tit.nome.includes('Magnata')) cfg.magnataVendido = true; salvarConfig(cfg); }
      if (typeof _itemReq !== 'undefined' && Object.prototype.hasOwnProperty.call(_estC, _itemReq) && _estC[_itemReq] > 0) {
      _estC[_itemReq] -= 1;
      salvarEstoqueGlobal(_estC);
    }
    salvarDb(db);
    const _restTxt = (typeof _itemReq !== 'undefined' && Object.prototype.hasOwnProperty.call(_estC, _itemReq)) ? '\n📦 *Estoque global restante:* *' + _estC[_itemReq] + '/10*' : '';
    return responder(('👑 Título *' + tit.nome + '* comprado e equipado!') + _restTxt);
    }

    return responder('❌ Item inválido! Veja *' + p + 'loja*.');
  }

  return false;
}

module.exports = { comandosMercado };
