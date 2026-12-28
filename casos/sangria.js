const config = require('../config');
const { fmtNum, parseValorAposta } = require('./parser_apostas');
const { lerDbRapido, salvarDbRapido, lerCfgRapido, salvarCfgRapido } = require('./cache_db');

function iniciarLoopSangria(sock) {
  if (global._loopSangria) clearInterval(global._loopSangria);
  global._loopSangria = setInterval(async () => {
    const cfg = lerCfgRapido();
    if (!cfg.sangrias) return;
    const db = lerDbRapido();
    let mudou = false;

    for (const [jid, regra] of Object.entries(cfg.sangrias)) {
      if (!regra || !regra.ativo) continue;
      if (Date.now() - (regra.ultimaExec || 0) < 3600000) continue; // a cada 1h
      regra.ultimaExec = Date.now();
      let afetados = 0, totalDrenado = 0;

      for (const mId of (regra.participantes || [])) {
        const u = db[mId];
        if (!u || (u.sangue || 0) <= regra.minimo) continue;
        const tirar = regra.tipo === 'pct'
          ? Math.floor(u.sangue * (regra.valor / 100))
          : Math.min(u.sangue - regra.minimo, regra.valor);
        if (tirar > 0) {
          u.sangue = Math.max(0, u.sangue - tirar);
          totalDrenado += tirar;
          afetados++;
          mudou = true;
        }
      }
      if (afetados > 0) {
        sock.sendMessage(jid, {
          text: `🩸 *SANGRIA PERIÓDICA APLICADA!*\n📉 *${afetados} vampiro(s)* acima de *${fmtNum(regra.minimo)} 🩸* sofreram drenagem na carteira!\n🔥 *Total drenado:* *${fmtNum(totalDrenado)} 🩸* _(Cofre e Investimentos intactos)_`
        }).catch(() => {});
      }
    }
    if (mudou) salvarDbRapido(db);
    salvarCfgRapido(cfg);
  }, 60000);
}

async function comandoSangria({ sock, from, remetente, args, isDono, isSubdono, responder }) {
  const p = config.prefixo || '*';
  const cfg = lerCfgRapido();
  if (!cfg.sangrias) cfg.sangrias = {};

  if (from.endsWith('@g.us') && cfg.sangrias[from]?.ativo && remetente) {
    if (!Array.isArray(cfg.sangrias[from].participantes)) cfg.sangrias[from].participantes = [];
    if (!cfg.sangrias[from].participantes.includes(remetente)) {
      cfg.sangrias[from].participantes.push(remetente);
      salvarCfgRapido(cfg);
    }
  }

  if (!isDono && !isSubdono) return responder('🛡️ Apenas *Dono* ou *Subdono* podem configurar a Sangria!');
  const sub = String(args[0] || '').toLowerCase();

  if (sub === 'off' || sub === 'desativar') {
    delete cfg.sangrias[from];
    salvarCfgRapido(cfg);
    return responder('🔕 *Sangria desativada* neste chat!');
  }
  if (!sub || sub === 'status') {
    const r = cfg.sangrias[from];
    if (!r || !r.ativo) return responder(`🩸 *SANGRIA INATIVA*\n👉 Ativar: *${p}sangria [mínimo] [valor, %, ½, 1/3]*\nEx: *${p}sangria 100m 15%*`);
    return responder(`🩸 *SANGRIA ATIVA NESTE CHAT*\n• *Mínimo:* *${fmtNum(r.minimo)} 🩸*\n• *Drenagem:* *${r.label}*\n• *Monitorados:* ${(r.participantes || []).length} membro(s)\n👉 Desativar: *${p}sangria off*`);
  }

  const minimo = parseValorAposta(args[0], 1e24);
  const rawDreno = String(args[1] || '').toLowerCase().replace('½', '1/2').replace('⅓', '1/3').replace('¼', '1/4').replace('¾', '3/4');
  if (!minimo || minimo < 1000 || !rawDreno) return responder(`🩸 Use: *${p}sangria [mínimo] [valor, %, fração]*\nEx: *${p}sangria 100m 15%* ou *${p}sangria 500k 1/4*`);

  let tipo = 'fixo', valor = 0, label = rawDreno;
  const mPct = rawDreno.match(/^(\d+(?:[.,]\d+)?)%$/);
  const mFrac = rawDreno.match(/^(\d+)\/(\d+)$/);
  if (mPct) { tipo = 'pct'; valor = Math.min(90, Math.max(1, parseFloat(mPct[1].replace(',', '.')))); label = valor + '%'; }
  else if (mFrac && Number(mFrac[2]) > 0) { tipo = 'pct'; valor = Math.min(90, Math.max(1, (Number(mFrac[1]) / Number(mFrac[2])) * 100)); label = rawDreno + ' (' + valor.toFixed(1) + '%)'; }
  else { valor = parseValorAposta(rawDreno, 1e24); label = fmtNum(valor) + ' 🩸'; }

  if (!valor || valor <= 0) return responder('❌ Valor ou porcentagem de sangria inválido!');
  cfg.sangrias[from] = { ativo: true, minimo, tipo, valor, label, ultimaExec: Date.now(), participantes: cfg.sangrias[from]?.participantes || [] };
  salvarCfgRapido(cfg);
  return responder(`🩸🔥 *SANGRIA ATIVADA NESTE CHAT!*\n• *Saldo mínimo:* *${fmtNum(minimo)} 🩸*\n• *Redução a cada 1h:* *${label}* _(apenas da carteira livre)_`);
}

module.exports = { comandoSangria, iniciarLoopSangria };
