const { TABELA_NIVEL_PET } = require('./familiares_dados');
function aplicarPassivasFamiliar(user, saldoAntes, saldoDepois) {
  const eq = Array.isArray(user.petsEquipados) ? user.petsEquipados : [];
  if (!eq.length) return;

  let bonusLucroPct = 0;
  for (const pt of eq) {
    const st = TABELA_NIVEL_PET[pt.nivel] || TABELA_NIVEL_PET[1];
    bonusLucroPct += (st.lucro || 0);
  }
  if (eq.some(x => x.id === 'dragao')) bonusLucroPct += 15;
  if (eq.some(x => x.id === 'ceifador')) bonusLucroPct += 25;

  if (saldoDepois > saldoAntes && bonusLucroPct > 0) {
    user.sangue = (user.sangue || 0) + Math.floor((saldoDepois - saldoAntes) * (bonusLucroPct / 100));
  } else if (saldoDepois < saldoAntes) {
    const perda = saldoAntes - saldoDepois;
    if (eq.some(x => x.id === 'esqueleto') && Date.now() - (user.ultimoEsqueleto || 0) >= 1200000) {
      user.ultimoEsqueleto = Date.now();
      user.sangue = saldoAntes;
      return;
    }
    if (eq.some(x => x.id === 'banshee')) {
      user.sangue = (user.sangue || 0) + Math.floor(perda * 0.15);
    }
    if ((user.sangue || 0) <= 0 && eq.some(x => x.id === 'fenix') && Date.now() - (user.ultimaFenix || 0) >= 43200000) {
      user.ultimaFenix = Date.now();
      user.sangue = Math.max(1000, Math.floor(saldoAntes * 0.30));
    }
  }
}

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

async function aplicarReliquiasAntes({ sock, from, remetente, msg, comando, responder }) {
  if (!fs.existsSync(caminhoDb)) return false;
  const db = lerDb();
  const user = db[remetente];
  if (!user) return false;

  // 1. Anel de Prata 💍 — Dobra o *diario / *daily (+300 extra)
  if ((comando === 'diario' || comando === 'daily') && (user.aneis || 0) > 0) {
    if (Date.now() - (user.ultimoDiario || 0) >= 43200000) {
      user.aneis -= 1;
      user.sangue = (user.sangue || 0) + 300;
      salvarDb(db);
    }
  }

  // 2. Bíblia do Rei 📕 — Escudo orbital que reflete roubo e aplica multa no ladrão
  if (['roubar', 'assaltar', 'saquear'].includes(comando)) {
    const alvo = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg?.message?.extendedTextMessage?.contextInfo?.participant;
    if (alvo && db[alvo] && (db[alvo].biblias || 0) > 0) {
      db[alvo].biblias -= 1;
      const multa = Math.min(user.sangue || 0, Math.max(250, Math.floor((user.sangue || 0) * 0.15)));
      user.sangue = Math.max(0, (user.sangue || 0) - multa);
      db[alvo].sangue = (db[alvo].sangue || 0) + multa;
      salvarDb(db);
      await sock.sendMessage(from, {
        text: '📕 *BÍBLIA DO REI ATIVADA!* O escudo orbital de @' + alvo.split('@')[0] + ' refletiu o assalto de @' + remetente.split('@')[0] + ' e aplicou uma multa de *' + multa.toLocaleString('pt-BR') + ' 🩸*!',
        mentions: [alvo, remetente]
      }, { quoted: msg });
      return true;
    }
  }

  return false;
}

function aplicarReliquiasDepois(remetente, saldoAntes) {
  try {
    if (!fs.existsSync(caminhoDb)) return;
    const db = lerDb();
    const user = db[remetente];
    if (!user) return;
    aplicarPassivasFamiliar(user, saldoAntes, user.sangue || 0);
    const saldoDepois = user.sangue || 0;
    const perdeu = saldoAntes - saldoDepois;

    if (perdeu > 0) {
      // Pacto de Sangue 📜: devolve 50% da perda
      if ((user.pactos || 0) > 0) {
        user.pactos -= 1;
        user.sangue += Math.floor(perdeu * 0.5);
        salvarDb(db);
      }
      // Elixir da Imortalidade 🧪: impede zerar o saldo
      if ((user.sangue || 0) === 0 && (user.elixires || 0) > 0) {
        user.elixires -= 1;
        user.sangue = Math.max(500, Math.floor(saldoAntes * 0.25));
        salvarDb(db);
      }
    } else if (saldoDepois > saldoAntes) {
      // Trevo Carmesim 🍀 ou Candelabro Sombrio 🕯️: +25% bônus na vitória
      if ((user.trevos || 0) > 0) {
        user.trevos -= 1;
        user.sangue += Math.floor((saldoDepois - saldoAntes) * 0.25);
        salvarDb(db);
      } else if ((user.candelabros || 0) > 0) {
        user.candelabros -= 1;
        user.sangue += Math.floor((saldoDepois - saldoAntes) * 0.25);
        salvarDb(db);
      }
    }
  } catch {}
}

module.exports = { aplicarReliquiasAntes, aplicarReliquiasDepois };
