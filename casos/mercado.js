const fs = require('fs');
const config = require('../config');
const { lerConfig, salvarConfig } = require('./sistema');
const { lerEstoqueGlobal12h, baixarEstoqueGlobal12h } = require('./loja_dados');
const { listaTitulos } = require('./loja_titulos');
const { PRECOS_CAIXA, sortearCaixaPet } = require('./familiares_dados');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');
const { fmtNum, ehDonoOuBot } = require('./parser_apostas');
const ESTOQUE_PATH = './dados/estoque_global_12h.json';

async function comandosMercado(sock, msg, comando, args, texto, from, remetente, nomeUsuario, responder, reagir) {
  const p = config.prefixo;
  if (comando === 'reabastecer') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Apenas o Dono pode reabastecer!');
    lerEstoqueGlobal12h(true);
    return responder('📦✨ *LOJA GLOBAL 12H REABASTECIDA!*');
  }
  const cmds = ['mercado', 'loja', 'comprar', 'equipar', 'titulos', 'lojatitulos', 'meustitulos', 'mochila', 'inventario'];
  if (!cmds.includes(comando)) return false;

  const db = lerDbRapido(), cfg = lerConfig();
  if (!db[remetente]) db[remetente] = { nome: nomeUsuario, sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const user = db[remetente];
  if (!Array.isArray(user.titulosObtidos)) user.titulosObtidos = [];
  const rot = lerEstoqueGlobal12h(false);

  if (comando === 'mochila' || comando === 'inventario') {
    await reagir('🎒');
    const itensM = [['🛡️ Alho', user.escudo], ['🧥 Capa', user.capas], ['🪞 Espelho', user.espelhos], ['🗿 Máscara', user.mascaras], ['💧 Água Benta', user.aguasBentas], ['✝️ Cruz', user.cruzes], ['⚜️ Crucifixo', user.crucifixos], ['🪢 Chicote', user.chicotes], ['🪃 Lâmina', user.laminas], ['🧪 Elixir', user.elixires], ['🍀 Trevo', user.trevos], ['🕯️ Candelabro', user.candelabros], ['📜 Pacto', user.pactos], ['🌕 Orbe', user.orbes], ['👑 Coroa', user.coroas], ['📕 Bíblia', user.biblias], ['📘 Tomo', user.tomos], ['💍 Anel', user.aneis], ['📿 Terço', user.tercos], ['⌛ Ampulheta', user.ampulhetas]];
    const ativos = itensM.filter(([, q]) => (q || 0) > 0).map(([n, q]) => `• ${n}: *${q}*`);
    return responder(ativos.length ? `🎒 *MOCHILA DE RELÍQUIAS*\n\n${ativos.join('\n')}` : `🎒 *MOCHILA VAZIA* — Visite *${p}loja*!`);
  }

  if (comando === 'mercado' || comando === 'loja') {
    await reagir('🛍️');
    const txtItens = rot.itens.map(r => {
      const disp = rot.estoque[r.id] ?? 0;
      return `*${r.id}.* *${r.nome}* — ${fmtNum(r.preco)} 🩸 ${disp === 0 ? '❌ *ESGOTADO*' : `_(Disp: ${disp}/5)_`}\n   ↳ ${r.desc}`;
    }).join('\n');
    const cx = rot.caixas || { comum: 10, epica: 5, lendaria: 2, mitica: 1 };
    const txtCx = `• *${p}comprar caixa comum* — *1K 🩸* _(${cx.comum}/10)_\n• *${p}comprar caixa epica* — *1M 🩸* _(${cx.epica}/5)_\n• *${p}comprar caixa lendaria* — *1B 🩸* _(${cx.lendaria}/2)_\n• *${p}comprar caixa mitica* — *1T 🩸* _(${cx.mitica}/1)_`;
    return responder(`🛍️🩸 *EMPÓRIO CARMESIM (12H)*\n💰 *Saldo:* *${fmtNum(user.sangue || 0)} 🩸* | ⏳ ${rot.minsRest}m\n\n🧪 *ITENS EM ROTAÇÃO*\n${txtItens}\n\n📦 *CAIXAS DE FAMILIAR*\n${txtCx}\n\n👉 *${p}comprar [1-19] [qtd]* | 👑 *${p}lojatitulos* | 🎖️ *${p}meustitulos*`);
  }

  if (comando === 'titulos' || comando === 'lojatitulos') {
    const disp = [], unic = [];
    for (const [num, info] of Object.entries(listaTitulos)) {
      const tem = user.titulosObtidos.includes(info.nome);
      if (info.secreto && !tem) continue;
      if (info.unico) unic.push(`*${num}.* *${info.nome}* — ${tem ? '✅' : `*${fmtNum(info.preco)} 🩸*`}`);
      else if (!tem) disp.push(`*${num}.* *${info.nome}* — *${fmtNum(info.preco)} 🩸*`);
    }
    return responder(`👑 *LOJA DE TÍTULOS*\n\n🛒 *DISPONÍVEIS (${disp.length})*\n${disp.join('\n') || '_Todos comprados!_'}\n\n🌟 *ÚNICOS / LEILÃO*\n${unic.join('\n')}\n\n👉 *${p}comprar [nº]* | *${p}meustitulos*`);
  }

  if (comando === 'meustitulos') {
    if (!user.titulosObtidos.length) return responder(`🎖️ Nenhum título desbloqueado! Veja *${p}lojatitulos*.`);
    const lista = user.titulosObtidos.map((t, i) => `*${i + 1}.* *${t}*${user.titulo === t ? ' ✅' : ''}`).join('\n');
    return responder(`🎖️ *MEUS TÍTULOS (${user.titulosObtidos.length})*\n\n${lista}\n\n👉 *${p}equipar [nº ou nome]*`);
  }

  if (comando === 'equipar') {
    const rawArg = (texto || args.join(' ') || '').trim();
    const num = rawArg.replace(/[^0-9]/g, '');
    let esc = num ? listaTitulos[num] : Object.values(listaTitulos).find(t => t.nome.toLowerCase().includes(rawArg.toLowerCase()));
    if (!esc && rawArg) {
      const idxP = parseInt(rawArg, 10) - 1;
      const ach = (!isNaN(idxP) && user.titulosObtidos[idxP]) ? user.titulosObtidos[idxP] : user.titulosObtidos.find(t => t.toLowerCase().includes(rawArg.toLowerCase()));
      if (ach) esc = { nome: ach };
    }
    if (!esc || !user.titulosObtidos.includes(esc.nome)) return responder(`❌ Título não encontrado! Veja *${p}meustitulos*.`);
    user.titulo = esc.nome; salvarDbRapido(db);
    return responder(`🎖️ Título *${esc.nome}* equipado!`);
  }

  if (comando === 'comprar') {
    const arg0 = String(args[0] || '').toLowerCase();
    if (arg0 === 'caixa' || arg0 === 'caixapet') {
      const tipo = String(args[1] || '').toLowerCase();
      const custo = PRECOS_CAIXA[tipo];
      if (!custo) return responder(`📦 Use: *${p}comprar caixa [comum|epica|lendaria|mitica]*`);
      const dispCx = rot.caixas?.[tipo] ?? 0;
      if (dispCx <= 0) return responder('❌ *ESTOQUE ESGOTADO!*');
      if ((user.sangue || 0) < custo) return responder(`🩸 Custa *${fmtNum(custo)} 🩸*.`);
      user.sangue -= custo; rot.caixas[tipo] = dispCx - 1;
      fs.writeFileSync(ESTOQUE_PATH, JSON.stringify({ janela: rot.janela, estoque: rot.estoque, caixas: rot.caixas }, null, 2));
      if (!Array.isArray(user.petsGuardados)) user.petsGuardados = [];
      if (!Array.isArray(user.petsEquipados)) user.petsEquipados = [];
      const sort = sortearCaixaPet(tipo, user.petsEquipados.length + user.petsGuardados.length);
      if (!sort) { salvarDbRapido(db); return responder(`📦 *CAIXA VAZIA!* 💨 _(Restam ${rot.caixas[tipo]})_`); }
      if ([...user.petsEquipados, ...user.petsGuardados].some(x => x.id === sort.id)) {
        const reemb = Math.floor(custo * 0.5); user.sangue += reemb; salvarDbRapido(db);
        return responder(`📦 *REPETIDO (${sort.nome})!* Devolvido *+${fmtNum(reemb)} 🩸*!`);
      }
      user.petsGuardados.push(sort); salvarDbRapido(db);
      return responder(`🎉 *NOVO FAMILIAR:* *${sort.nome}* (${sort.raridade})\n👉 *${p}equiparpet ${user.petsGuardados.length}*`);
    }

    const item = arg0.replace(/[^0-9]/g, '');
    const qtd = Math.min(5, Math.max(1, parseInt(args[1], 10) || 1));
    const itemLoja = rot.itens.find(r => r.id === item);
    if (itemLoja) {
      const disp = rot.estoque[itemLoja.id] ?? 0;
      if (disp < qtd) return responder(`❌ Restam *${disp}/5*!`);
      const tot = itemLoja.preco * qtd;
      if ((user.sangue || 0) < tot) return responder(`🩸 Custa *${fmtNum(tot)} 🩸*.`);
      if (itemLoja.id === '9' && (user.coroas || 0) + qtd > 5) return responder('👑 Máximo *5 Coroas*!');
      user.sangue -= tot; user[itemLoja.campo] = (user[itemLoja.campo] || 0) + (itemLoja.add * qtd);
      baixarEstoqueGlobal12h(itemLoja.id, qtd); salvarDbRapido(db);
      return responder(`✨ Comprou *${qtd}x ${itemLoja.nome}*!`);
    }

    const tit = listaTitulos[item];
    if (tit && !tit.secreto) {
      if (user.titulosObtidos.includes(tit.nome)) return responder('📦 Já possui!');
      if (tit.unico && (cfg.unicosVendidos?.[tit.nome] || (tit.nome.includes('Magnata') && cfg.magnataVendido))) return responder('❌ Título único já vendido!');
      if ((user.sangue || 0) < tit.preco) return responder(`🩸 Custa *${fmtNum(tit.preco)} 🩸*.`);
      user.sangue -= tit.preco; user.titulosObtidos.push(tit.nome); user.titulo = tit.nome;
      if (tit.unico) { if (!cfg.unicosVendidos) cfg.unicosVendidos = {}; cfg.unicosVendidos[tit.nome] = true; salvarConfig(cfg); }
      salvarDbRapido(db);
      return responder(`👑 Título *${tit.nome}* comprado e equipado!`);
    }
    return responder(`❌ Código inválido! Veja *${p}loja* ou *${p}lojatitulos*.`);
  }
  return false;
}
module.exports = { comandosMercado };
