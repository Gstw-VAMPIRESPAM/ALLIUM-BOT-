const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const { calcularPoderPet } = require('./familiares_dados');
const { lerDbRapido } = require('./cache_db');
const caminhoClas = './dados/clas.json';
const caminhoTerr = './dados/territorios.json';

const TERR_BASE = {
  '1': { nome: '🏰 Castelo da Lua de Sangue', rendaHora: 150000, cd: 12 }, '2': { nome: '⛪ Catedral Abissal', rendaHora: 300000, cd: 15 },
  '3': { nome: '⛏️ Minas de Prata Negra', rendaHora: 600000, cd: 18 }, '4': { nome: '⚓ Porto das Sombras', rendaHora: 1200000, cd: 22 },
  '5': { nome: '🌲 Floresta dos Espectros', rendaHora: 2000000, cd: 26 }, '6': { nome: '🏛️ Ruínas de Valáquia', rendaHora: 3200000, cd: 30 },
  '7': { nome: '🌋 Forja Carmesim', rendaHora: 4800000, cd: 35 }, '8': { nome: '👁️ Torre do Eclipse', rendaHora: 6500000, cd: 40 },
  '9': { nome: '🕸️ Cidadela de Obsidiana', rendaHora: 8200000, cd: 45 }, '10': { nome: '👑 Trono do Abismo Eterno', rendaHora: 10000000, cd: 52 }
};

function lerClas() { return fs.existsSync(caminhoClas) ? JSON.parse(fs.readFileSync(caminhoClas, 'utf8')) : {}; }
function salvarClas(c) { fs.writeFileSync(caminhoClas, JSON.stringify(c, null, 2)); }
function lerTerr() {
  const atual = fs.existsSync(caminhoTerr) ? JSON.parse(fs.readFileSync(caminhoTerr, 'utf8')) : {};
  for (const [k, b] of Object.entries(TERR_BASE)) {
    if (!atual[k]) atual[k] = { ...b, donoCla: null, desde: 0, fort: 0, escudoAte: 0 };
    if (typeof atual[k].fort !== 'number') atual[k].fort = 0;
  }
  return atual;
}
function salvarTerr(t) { fs.writeFileSync(caminhoTerr, JSON.stringify(t, null, 2)); }
function bonusPetDadoGuerra(user) {
  let b = 0, tags = [];
  for (const pt of (user?.petsEquipados || [])) {
    const pwr = calcularPoderPet(pt);
    if (pt.id === 'wojtek') { const v = Math.min(12, Math.round(crypto.randomInt(2, 6) * pwr)); b += v; tags.push(`🐻 Wojtek +${v}`); }
    if (pt.id === 'hidra') { const v = Math.min(16, Math.round(crypto.randomInt(4, 9) * pwr)); b += v; tags.push(`🐉 Hidra +${v}`); }
    if (pt.id === 'golem') { const v = Math.min(10, Math.round(3 * pwr)); b += v; tags.push(`🗿 Golem +${v}`); }
  }
  return { bonus: b, tag: tags.length ? ` (${tags.join(', ')})` : '' };
}
function acharCla(clas, jid) {
  for (const [id, c] of Object.entries(clas)) {
    if (c.lider === jid || c.sublider === jid || (c.membros || []).includes(jid)) return { id, cla: c, ehComando: c.lider === jid || c.sublider === jid };
  }
  return null;
}
const CERCOS_ATIVOS = new Map();

async function comandoClasTerritorios({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  const sub = String(args[0] || '').toLowerCase();
  const clas = lerClas(), terr = lerTerr(), db = lerDbRapido();
  const meu = acharCla(clas, remetente);
  const idLuaSangue = String((Math.floor(Date.now() / (6 * 3600000)) % 10) + 1);

  if (comando === 'cla' && ['sublider', 'aviso', 'aliar', 'transferir'].includes(sub)) {
    if (!meu) return responder('🏰 Você não pertence a nenhum clã!');
    const { id, cla } = meu;
    if (sub === 'sublider' && cla.lider === remetente) {
      const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
      if (!alvo || !(cla.membros || []).includes(alvo)) return responder(`🎯 Use: *${p}cla sublider @membro*`);
      cla.sublider = alvo; salvarClas(clas); return responder(`🎖️ Sub-Líder de *${cla.nome}* atualizado!`);
    }
    if (sub === 'aviso' && meu.ehComando) { cla.aviso = args.slice(1).join(' ').slice(0, 140); salvarClas(clas); return responder('📢 Mural atualizado!'); }
    if (sub === 'aliar' && cla.lider === remetente) {
      const outro = acharCla(clas, msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]);
      if (!outro || outro.id === id) return responder(`🤝 Marque o líder rival!`);
      cla.aliados = [...new Set([...(cla.aliados || []), outro.id])]; outro.cla.aliados = [...new Set([...(outro.cla.aliados || []), id])];
      salvarClas(clas); return responder(`🤝 Aliança firmada com *${outro.cla.nome}*!`);
    }
    if (sub === 'transferir' && cla.lider === remetente) {
      const outro = acharCla(clas, msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]);
      const val = parseValorAposta(args.slice(1).find(a => !a.startsWith('@')), cla.cofre || 0);
      if (!outro || outro.id === id || !val || (cla.cofre || 0) < val) return responder('💰 Valor ou clã inválido!');
      cla.cofre -= val; outro.cla.cofre = (outro.cla.cofre || 0) + val; salvarClas(clas);
      return responder(`💸 Transferiu *${fmtNum(val)} 🩸* para *${outro.cla.nome}*!`);
    }
  }
  if (!['territorios', 'fortificar', 'dominar', 'rolardominio', 'saquearterritorio', 'coletarterritorio'].includes(comando)) return false;

  if (comando === 'territorios') {
    let txt = `🗺️ *TERRITÓRIOS 2.0* _(🌕 Lua de Sangue 2x: #${idLuaSangue})_\n\n`;
    for (const [k, t] of Object.entries(terr)) {
      const dono = t.donoCla && clas[t.donoCla] ? `*${clas[t.donoCla].nome}*` : `_Livre (CD ${t.cd})_`;
      txt += `*${k}.* *${t.nome}*${k === idLuaSangue ? ' 🌕2x' : ''}${(t.escudoAte || 0) > Date.now() ? ' 🛡️' : ''}\n   💰 ${fmtNum(t.rendaHora)}/h | 🧱 Nv.${t.fort || 0} | 🏴 ${dono}\n`;
    }
    return responder(txt + `\n👉 *${p}dominar [1-10]* | *${p}rolardominio* | *${p}fortificar [1-10]* | *${p}saquearterritorio [1-10]* | *${p}coletarterritorio*`);
  }
  if (!meu) return responder('🏰 Você precisa pertencer a um clã!');

  if (comando === 'fortificar') {
    if (!meu.ehComando) return responder('👑 Apenas Líder ou Sub-Líder pode fortificar!');
    const t = terr[String(args[0] || '').trim()];
    if (!t || t.donoCla !== meu.id || (t.fort || 0) >= 5) return responder('❌ Território inválido ou já no Nv.5!');
    const custo = ((t.fort || 0) + 1) * 500000;
    if ((meu.cla.cofre || 0) < custo) return responder(`💰 Custa *${fmtNum(custo)} 🩸* do cofre!`);
    meu.cla.cofre -= custo; t.fort = (t.fort || 0) + 1; salvarClas(clas); salvarTerr(terr);
    return responder(`🧱✨ *${t.nome}* fortificado para *Muralha Nv.${t.fort}*!`);
  }
  if (comando === 'saquearterritorio') {
    const t = terr[String(args[0] || '').trim()];
    if (!t || !t.donoCla || t.donoCla === meu.id) return responder('❌ Escolha um território rival!');
    const d20 = crypto.randomInt(1, 21), petB = bonusPetDadoGuerra(db[remetente]);
    const total = d20 + (meu.cla.nivel || 1) + petB.bonus, meta = 16 + (t.fort || 0) * 2;
    if (total < meta) return responder(`🚨 *SAQUE FALHOU!* Tirou *${total}* (precisava *${meta}*).`);
    const hrs = Math.min(24, Math.max(0, (Date.now() - (t.desde || Date.now())) / 3600000));
    const roubado = Math.max(5000, Math.floor(t.rendaHora * hrs * 0.3));
    t.desde = Date.now(); meu.cla.cofre = (meu.cla.cofre || 0) + roubado; salvarClas(clas); salvarTerr(terr);
    return responder(`🗡️🎲 *SAQUEU!* d20: *${d20}*${petB.tag} = *${total}* ➔ *+${fmtNum(roubado)} 🩸*!`);
  }
  if (comando === 'dominar') {
    if (!meu.ehComando || CERCOS_ATIVOS.has(from)) return responder('⚠️ Restrito ao Líder/Sub-Líder ou cerco já ativo!');
    const idT = String(args[0] || '').trim(), t = terr[idT];
    if (!t || t.donoCla === meu.id) return responder('❌ Território inválido ou já é seu!');
    if ((t.escudoAte || 0) > Date.now()) return responder(`🛡️ Escudo Pós-Conquista ativo por *${Math.ceil((t.escudoAte - Date.now()) / 60000)} min*!`);
    const custo = t.rendaHora * 2;
    if ((meu.cla.cofre || 0) < custo) return responder(`💰 Precisa de *${fmtNum(custo)} 🩸* no cofre!`);
    meu.cla.cofre -= custo; salvarClas(clas);
    CERCOS_ATIVOS.set(from, { idT, nomeTerr: t.nome, cd: (t.cd || 15) + (t.fort || 0) * 4, atkCla: meu.id, atkNome: meu.cla.nome, atkPts: 0, atkJids: [], defCla: t.donoCla, defNome: clas[t.donoCla]?.nome || 'Guarda Local', defPts: 0, defJids: [] });
    setTimeout(async () => {
      const c = CERCOS_ATIVOS.get(from); if (!c || c.idT !== idT) return;
      CERCOS_ATIVOS.delete(from);
      const cls = lerClas(), trs = lerTerr();
      const defFinal = c.defCla ? (c.defPts || (cls[c.defCla]?.nivel || 1) * 8 + (trs[idT].fort || 0) * 4) : c.cd;
      if (c.atkPts >= defFinal && c.atkPts > 0) {
        trs[idT].donoCla = c.atkCla; trs[idT].desde = Date.now(); trs[idT].fort = 0; trs[idT].escudoAte = Date.now() + 2 * 3600000;
        salvarTerr(trs);
        await sock.sendMessage(from, { text: `🏴🔥 *${c.nomeTerr} CONQUISTADO POR ${c.atkNome}!* (${c.atkPts} x ${defFinal}) 🛡️ Escudo 2h ativo!` }).catch(() => {});
      } else await sock.sendMessage(from, { text: `🛡️ *CERCO REPELIDO EM ${c.nomeTerr}!* (${c.atkPts} x ${defFinal})` }).catch(() => {});
    }, 60000);
    return responder(`⚔️🗺️ *CERCO INICIADO EM ${t.nome} (60s)!*\n👉 Até 3 guerreiros de cada clã: digitem *${p}rolardominio* para rolar o dado + bônus de Pets!`);
  }
  if (comando === 'rolardominio') {
    const c = CERCOS_ATIVOS.get(from); if (!c) return responder('ℹ️ Nenhum cerco ativo!');
    const ehAtk = meu.id === c.atkCla, ehDef = c.defCla && meu.id === c.defCla;
    if (!ehAtk && !ehDef) return responder('⚠️ Seu clã não está neste cerco!');
    const lista = ehAtk ? c.atkJids : c.defJids;
    if (lista.includes(remetente) || lista.length >= 3) return responder('⚠️ Já rolou ou esquadrão cheio!');
    lista.push(remetente);
    const d20 = crypto.randomInt(1, 21), petB = bonusPetDadoGuerra(db[remetente]);
    const pts = d20 + (meu.cla.nivel || 1) + petB.bonus;
    if (ehAtk) c.atkPts += pts; else c.defPts += pts;
    return responder('🎲 @' + remetente.split('@')[0] + ' rolou:\n• *Dado d20:* *' + d20 + '* + *Clã Nv.' + (meu.cla.nivel || 1) + '*' + (petB.tag ? ' + ' + petB.tag.replace(/[()]/g, '') : '') + ' = *+' + pts + ' pts*!\n📊 *Placar:* 🔴 ' + c.atkPts + ' x 🔵 ' + (c.defCla ? c.defPts : c.cd + ' (Meta)'));
  }
  if (comando === 'coletarterritorio') {
    let tot = 0, qtd = 0;
    const hidra = (db[remetente]?.petsEquipados || []).find(x => x.id === 'hidra');
    const multHidra = hidra ? Math.min(1.5, 1.2 + (hidra.nivel || 1) * 0.02 + (hidra.ascensao || 0) * 0.03) : 1;
    for (const [k, t] of Object.entries(terr)) {
      if (t.donoCla === meu.id) {
        const hrs = Math.min(24, Math.max(0, (Date.now() - (t.desde || Date.now())) / 3600000));
        const g = Math.floor(t.rendaHora * hrs * (k === idLuaSangue ? 2 : 1) * multHidra);
        if (g > 0) { tot += g; t.desde = Date.now(); qtd++; }
      }
    }
    if (tot <= 0) return responder('⏳ Nenhuma renda acumulada.');
    meu.cla.cofre = (meu.cla.cofre || 0) + tot; salvarClas(clas); salvarTerr(terr);
    return responder(`💰🗺️ *RENDA COLETADA (${qtd} território(s)):* *+${fmtNum(tot)} 🩸* no cofre de *${meu.cla.nome}*!`);
  }
  return false;
}
module.exports = { comandoClasTerritorios, bonusPetDadoGuerra };
