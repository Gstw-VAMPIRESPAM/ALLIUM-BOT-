const fs = require('fs');
const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const caminhoClas = './dados/clas.json';
const caminhoTerr = './dados/territorios.json';

function lerClas() { return fs.existsSync(caminhoClas) ? JSON.parse(fs.readFileSync(caminhoClas)) : {}; }
function salvarClas(c) { fs.writeFileSync(caminhoClas, JSON.stringify(c, null, 2)); }
function lerTerr() {
  if (fs.existsSync(caminhoTerr)) return JSON.parse(fs.readFileSync(caminhoTerr));
  return {
    '1': { nome: '🏰 Castelo da Lua de Sangue', rendaHora: 150000, donoCla: null, desde: 0 },
    '2': { nome: '⛪ Catedral Abissal', rendaHora: 300000, donoCla: null, desde: 0 },
    '3': { nome: '⛏️ Minas de Prata Negra', rendaHora: 600000, donoCla: null, desde: 0 },
    '4': { nome: '⚓ Porto das Sombras', rendaHora: 1200000, donoCla: null, desde: 0 }
  };
}
function salvarTerr(t) { fs.writeFileSync(caminhoTerr, JSON.stringify(t, null, 2)); }

function acharCla(clas, jid) {
  for (const [id, c] of Object.entries(clas)) {
    if (c.lider === jid || c.sublider === jid || (Array.isArray(c.membros) && c.membros.includes(jid))) {
      return { id, cla: c, ehComando: c.lider === jid || c.sublider === jid };
    }
  }
  return null;
}

async function comandoClasTerritorios({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';
  const sub = String(args[0] || '').toLowerCase();

  // 1. Subcomandos novos de *cla: sublider | aviso | aliar | transferir
  if (comando === 'cla' && ['sublider', 'aviso', 'aliar', 'transferir'].includes(sub)) {
    const clas = lerClas();
    const meu = acharCla(clas, remetente);
    if (!meu) return responder('🏰 Você não pertence a nenhum clã!');
    const { id, cla } = meu;

    if (sub === 'sublider') {
      if (cla.lider !== remetente) return responder('👑 Apenas o *Líder* pode nomear um Sub-Líder!');
      const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
      if (!alvo || alvo === remetente || !(cla.membros || []).includes(alvo)) {
        return responder('🎯 Marque um membro do seu clã! Ex: *' + p + 'cla sublider @membro*');
      }
      cla.sublider = alvo;
      salvarClas(clas);
      return sock.sendMessage(from, { text: '🎖️ @' + alvo.split('@')[0] + ' foi promovido a *Sub-Líder* de *' + cla.nome + '*!', mentions: [alvo] }, { quoted: msg });
    }

    if (sub === 'aviso') {
      if (!meu.ehComando) return responder('👑 Apenas o Líder ou Sub-Líder pode alterar o mural!');
      const txtAviso = args.slice(1).join(' ').trim();
      if (!txtAviso) return responder('📢 Use: *' + p + 'cla aviso [mensagem]*');
      cla.aviso = txtAviso.slice(0, 140);
      salvarClas(clas);
      return responder('📢 *Aviso do Clã atualizado:* _"' + cla.aviso + '"_');
    }

    if (sub === 'aliar') {
      if (cla.lider !== remetente) return responder('👑 Apenas o Líder pode firmar alianças!');
      const alvoL = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
      const outro = alvoL ? acharCla(clas, alvoL) : null;
      if (!outro || outro.id === id) return responder('🤝 Marque o líder de outro clã! Ex: *' + p + 'cla aliar @lider*');
      if (!Array.isArray(cla.aliados)) cla.aliados = [];
      if (!Array.isArray(outro.cla.aliados)) outro.cla.aliados = [];
      if (!cla.aliados.includes(outro.id)) cla.aliados.push(outro.id);
      if (!outro.cla.aliados.includes(id)) outro.cla.aliados.push(id);
      salvarClas(clas);
      return responder('🤝⚔️ *ALIANÇA FIRMADA!* Os clãs *' + cla.nome + '* e *' + outro.cla.nome + '* agora são aliados!');
    }

    if (sub === 'transferir') {
      if (cla.lider !== remetente) return responder('👑 Apenas o Líder pode transferir sangue do cofre!');
      const alvoL = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
      const outro = alvoL ? acharCla(clas, alvoL) : null;
      const valStr = args.slice(1).find(a => !a.startsWith('@'));
      const val = parseValorAposta(valStr, cla.cofre || 0);
      if (!outro || outro.id === id || !val || val < 1000 || (cla.cofre || 0) < val) {
        return responder('💰 Use: *' + p + 'cla transferir @lider [valor]* (sai do cofre do seu clã)');
      }
      cla.cofre -= val;
      outro.cla.cofre = (outro.cla.cofre || 0) + val;
      salvarClas(clas);
      return responder('💸🏰 *' + cla.nome + '* transferiu *' + fmtNum(val) + ' 🩸* do cofre para o clã *' + outro.cla.nome + '*!');
    }
  }

  // 2. Territórios (*territorios | *dominar [1-4] | *coletarterritorio)
  if (['territorios', 'dominar', 'coletarterritorio'].includes(comando)) {
    const clas = lerClas();
    const terr = lerTerr();
    const meu = acharCla(clas, remetente);

    if (comando === 'territorios') {
      let txt = '🗺️ *TERRITÓRIOS SOMBRIOS DE CLÃ*\n\n';
      for (const [k, t] of Object.entries(terr)) {
        const donoNome = t.donoCla && clas[t.donoCla] ? '*' + clas[t.donoCla].nome + '*' : '_Livre (Sem dono)_';
        txt += '*' + k + '.* *' + t.nome + '*\n   💰 Renda: *' + fmtNum(t.rendaHora) + ' 🩸/hora* | 🏴 Domínio: ' + donoNome + '\n\n';
      }
      txt += '👉 Conquistar: *' + p + 'dominar [1-4]* | Coletar renda: *' + p + 'coletarterritorio*';
      return responder(txt);
    }

    if (!meu) return responder('🏰 Você precisa pertencer a um clã! Veja *' + p + 'cla*.');

    if (comando === 'dominar') {
      if (!meu.ehComando) return responder('👑 Apenas o Líder ou Sub-Líder pode iniciar a conquista de territórios!');
      const idT = String(args[0] || '').trim();
      const t = terr[idT];
      if (!t) return responder('❌ Escolha um território de *1 a 4*! Veja em *' + p + 'territorios*.');
      if (t.donoCla === meu.id) return responder('✅ Seu clã já domina *' + t.nome + '*!');

      const custoAtaque = t.rendaHora * 2;
      if ((meu.cla.cofre || 0) < custoAtaque) {
        return responder('💰 Conquistar *' + t.nome + '* exige *' + fmtNum(custoAtaque) + ' 🩸* no cofre do seu clã!');
      }

      meu.cla.cofre -= custoAtaque;
      const poderMeu = (meu.cla.nivel || 1) * 15 + Math.random() * 60;
      const poderDef = t.donoCla && clas[t.donoCla] ? (clas[t.donoCla].nivel || 1) * 14 + Math.random() * 55 : 20;

      if (poderMeu >= poderDef) {
        t.donoCla = meu.id;
        t.desde = Date.now();
        salvarClas(clas);
        salvarTerr(terr);
        return responder('🏴🔥 *TERRITÓRIO CONQUISTADO!* O clã *' + meu.cla.nome + '* agora domina *' + t.nome + '* (*+' + fmtNum(t.rendaHora) + ' 🩸/hora* para o cofre)!');
      }

      salvarClas(clas);
      return responder('⚔️💀 *INVASÃO REPELIDA!* Os defensores seguraram *' + t.nome + '*!');
    }

    if (comando === 'coletarterritorio') {
      let totalColetado = 0;
      let qtd = 0;
      for (const t of Object.values(terr)) {
        if (t.donoCla === meu.id) {
          const hrs = Math.min(24, Math.max(0, (Date.now() - (t.desde || Date.now())) / 3600000));
          const ganho = Math.floor(t.rendaHora * hrs);
          if (ganho > 0) {
            totalColetado += ganho;
            t.desde = Date.now();
            qtd++;
          }
        }
      }
      if (totalColetado <= 0) return responder('⏳ Nenhum rendimento acumulado nos seus territórios ainda (aguarde pelo menos alguns minutos).');
      meu.cla.cofre = (meu.cla.cofre || 0) + totalColetado;
      salvarClas(clas);
      salvarTerr(terr);
      return responder('💰🗺️ *RENDA DE TERRITÓRIOS COLETADA!* (*' + qtd + '* território(s))\n🏦 *+' + fmtNum(totalColetado) + ' 🩸* depositados no cofre de *' + meu.cla.nome + '*!');
    }
  }

  return false;
}

module.exports = { comandoClasTerritorios };
