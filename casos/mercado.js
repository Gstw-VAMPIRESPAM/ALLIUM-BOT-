const config = require('../config');
const { lerConfig, salvarConfig } = require('./sistema');
const { lerEstoqueGlobal12h, baixarEstoqueGlobal12h } = require('./loja_dados');
const { listaTitulos } = require('./loja_titulos');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');
const { ehDonoOuBot } = require('./parser_apostas');

async function comandosMercado(sock, msg, comando, args, texto, from, remetente, nomeUsuario, responder, reagir) {
  const p = config.prefixo;
  if (comando === 'reabastecer') {
    if (!ehDonoOuBot(msg, remetente)) return responder('🔱 Apenas o Dono pode reabastecer a loja global!');
    const rot = lerEstoqueGlobal12h(true);
    const resumo = rot.itens.map(it => `• *${it.id}.* ${it.nome}: *${rot.estoque[it.id]}/5*`).join('\n');
    return responder(`📦✨ *LOJA GLOBAL 12H REABASTECIDA (0 a 5)!*\n\n${resumo}`);
  }

  if (!['mercado', 'loja', 'comprar', 'equipar', 'titulos', 'meustitulos', 'mochila', 'inventario'].includes(comando)) return false;

  const db = lerDbRapido();
  const cfg = lerConfig();
  if (!db[remetente]) db[remetente] = { nome: nomeUsuario, sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const user = db[remetente];
  if (!Array.isArray(user.titulosObtidos)) user.titulosObtidos = [];
  const rot = lerEstoqueGlobal12h(false);

  if (comando === 'mochila' || comando === 'inventario') {
    await reagir('🎒');
    const cats = [
      { tit: '🛡️ *Defesa & Proteção*', itens: [['🛡️ Alho', user.escudo], ['🧥 Capa', user.capas], ['🪞 Espelho', user.espelhos], ['🗿 Máscara', user.mascaras], ['💧 Água Benta', user.aguasBentas]] },
      { tit: '⚔️ *Ataque & Masmorra*', itens: [['✝️ Cruz', user.cruzes], ['⚜️ Crucifixo', user.crucifixos], ['🪢 Chicote', user.chicotes], ['🪃 Lâmina Cruzada', user.laminas], ['🧪 Elixir', user.elixires]] },
      { tit: '🍀 *Cassino & Sorte*', itens: [['🍀 Trevo', user.trevos], ['🕯️ Candelabro', user.candelabros], ['📜 Pacto', user.pactos], ['🌕 Orbe', user.orbes]] },
      { tit: '👑 *Relíquias & Especiais*', itens: [['👑 Coroa', user.coroas], ['📕 Bíblia', user.biblias], ['📘 Tomo', user.tomos], ['💍 Anel', user.aneis], ['📿 Terço', user.tercos], ['⌛ Ampulheta', user.ampulhetas]] }
    ];
    const blocos = [];
    for (const c of cats) {
      const ativos = c.itens.filter(([, q]) => (q || 0) > 0).map(([n, q]) => `• ${n}: *${q}*`);
      if (ativos.length) blocos.push(c.tit + '\n' + ativos.join('\n'));
    }
    if (!blocos.length) return responder(`🎒 *SUA MOCHILA ESTÁ VAZIA*\n👉 Visite *${p}loja* para adquirir relíquias!`);
    return responder(`🎒 *MOCHILA DE RELÍQUIAS*\n━━━━━━━━━━━━━━━━━━━━\n${blocos.join('\n\n')}`);
  }

  if (comando === 'mercado' || comando === 'loja' || comando === 'titulos') {
    await reagir('🩸');
    const txtItens = rot.itens.map(r => {
      const disp = rot.estoque[r.id] ?? 0;
      const st = disp === 0 ? '❌ *ESGOTADO (0/5)*' : `_(Global: ${disp}/5)_`;
      return `*${r.id}.* *${r.nome}* — ${r.preco.toLocaleString('pt-BR')} 🩸 ${st}\n   ↳ ${r.desc}`;
    }).join('\n');

    let txtTit = '';
    for (const [num, info] of Object.entries(listaTitulos)) {
      const tem = user.titulosObtidos.includes(info.nome);
      if (info.secreto && !tem) continue;
      if (info.unico && (cfg.unicosVendidos?.[info.nome] || (info.nome.includes('Magnata') && cfg.magnataVendido)) && !tem) continue;
      const st = user.titulo === info.nome ? '✅ *(Equipado)*' : (tem ? `📦 *(${p}equipar ${num})*` : `— ${info.preco.toLocaleString('pt-BR')} 🩸`);
      txtTit += `*${num}.* *${info.nome}*${info.unico ? ' *[ÚNICO]*' : ''} ${st}\n`;
    }

    return responder(
      `🩸 *EMPÓRIO CARMESIM GLOBAL* 🦇\n💰 *Saldo:* ${(user.sangue || 0).toLocaleString('pt-BR')} 🩸 | ⏳ *Reseta em:* ${rot.minsRest} min\n\n` +
      `🧪 *ITENS & RELÍQUIAS (Estoque Compartilhado 0–5)*\n${txtItens}\n\n` +
      `👑 *TÍTULOS*\n${txtTit}\n👉 *${p}comprar [nº] [qtd]* | *${p}equipar [nº]* | *${p}mochila*`
    );
  }

  if (comando === 'meustitulos') {
    if (!user.titulosObtidos.length) return responder(`🎖️ Nenhum título desbloqueado! Veja *${p}loja*.`);
    const lista = user.titulosObtidos.map((t, i) => `*${i + 1}.* *${t}*${user.titulo === t ? ' ✅' : ''}`).join('\n');
    return responder(`🎖️ *SEUS TÍTULOS (${user.titulosObtidos.length})*\n\n${lista}\n\n👉 *${p}equipar [nº ou nome]*`);
  }

  if (comando === 'equipar') {
    const rawArg = (texto || args.join(' ') || '').trim();
    const num = rawArg.replace(/[^0-9]/g, '');
    let escolha = num ? listaTitulos[num] : Object.values(listaTitulos).find(t => t.nome.toLowerCase().includes(rawArg.toLowerCase()));
    if (!escolha && rawArg) {
      const idxP = parseInt(rawArg, 10) - 1;
      const ach = (!isNaN(idxP) && user.titulosObtidos[idxP]) ? user.titulosObtidos[idxP] : user.titulosObtidos.find(t => t.toLowerCase().includes(rawArg.toLowerCase()));
      if (ach) escolha = { nome: ach };
    }
    if (!escolha || !user.titulosObtidos.includes(escolha.nome)) return responder('❌ Título não encontrado ou bloqueado.');
    user.titulo = escolha.nome; salvarDbRapido(db);
    return responder(`🎖️ Título *${escolha.nome}* equipado!`);
  }

  if (comando === 'comprar') {
    const item = String(args[0] || '').replace(/[^0-9]/g, '');
    const qtd = Math.min(5, Math.max(1, parseInt(args[1], 10) || 1));
    const itemLoja = rot.itens.find(r => r.id === item);
    if (itemLoja) {
      const disp = rot.estoque[itemLoja.id] ?? 0;
      if (disp < qtd) return responder(`❌ *ESTOQUE GLOBAL INSUFICIENTE!* Restam apenas *${disp}/5* unidades de *${itemLoja.nome}* nesta janela de 12h!`);
      const esp = (user.petsEquipados || []).find(x => x.id === 'alquimista_pet');
      const descPct = esp ? Math.min(0.30, 0.10 + (esp.nivel || 1) * 0.015 + (esp.ascensao || 0) * 0.02) : 0;
      const tot = Math.floor(itemLoja.preco * qtd * (1 - descPct));
      if ((user.sangue || 0) < tot) return responder(`🩸 Sangue insuficiente (*${tot.toLocaleString('pt-BR')} 🩸*).`);
      if (itemLoja.id === '9' && (user.coroas || 0) + qtd > 5) return responder('👑 Máximo de *5 Coroas Vazias*!');
      user.sangue -= tot;
      user[itemLoja.campo] = (user[itemLoja.campo] || 0) + (itemLoja.add * qtd);
      baixarEstoqueGlobal12h(itemLoja.id, qtd);
      salvarDbRapido(db);
      return responder(`✨ Comprou *${qtd}x ${itemLoja.nome}*! _(Restam ${disp - qtd}/5 no servidor)_`);
    }
    const tit = listaTitulos[item];
    if (tit && !tit.secreto) {
      if (user.titulosObtidos.includes(tit.nome)) return responder('📦 Já obtido!');
      if (tit.unico && (cfg.unicosVendidos?.[tit.nome] || (tit.nome.includes('Magnata') && cfg.magnataVendido))) return responder('❌ Título único já vendido!');
      if ((user.sangue || 0) < tit.preco) return responder('🩸 Sangue insuficiente.');
      user.sangue -= tit.preco; user.titulosObtidos.push(tit.nome); user.titulo = tit.nome;
      if (tit.unico) { if (!cfg.unicosVendidos) cfg.unicosVendidos = {}; cfg.unicosVendidos[tit.nome] = true; if (tit.nome.includes('Magnata')) cfg.magnataVendido = true; salvarConfig(cfg); }
      salvarDbRapido(db);
      return responder(`👑 Título *${tit.nome}* comprado e equipado!`);
    }
    return responder(`❌ Item inválido! Veja *${p}loja*.`);
  }
  return false;
}
module.exports = { comandosMercado };
