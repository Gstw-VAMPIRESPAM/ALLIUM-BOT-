const fs = require('fs');
const crypto = require('crypto');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');
const caminhoAfk = './dados/afk.json';

function lerAfk() {
  if (!fs.existsSync(caminhoAfk)) fs.writeFileSync(caminhoAfk, JSON.stringify({}));
  return JSON.parse(fs.readFileSync(caminhoAfk, 'utf8'));
}
function salvarAfk(dados) { fs.writeFileSync(caminhoAfk, JSON.stringify(dados, null, 2)); }

async function verificarAfk(sock, msg, from, remetente, nomeUsuario) {
  const afkDb = lerAfk();
  if (afkDb[remetente] && !msg?.key?.fromMe && (Date.now() - (afkDb[remetente].inicio || 0) > 4000)) {
    const minsFora = Math.floor((Date.now() - afkDb[remetente].inicio) / 60000);
    delete afkDb[remetente];
    salvarAfk(afkDb);
    let msgRetorno = `🦇 *Bem-vindo(a) de volta, ${nomeUsuario}!* Modo ausente desativado (${minsFora} min fora).`;
    const db = lerDbRapido();
    if (db[remetente] && minsFora >= 2) {
      const blocos = Math.min(288, Math.floor(minsFora / 5) || 1);
      const nivelMult = 1 + ((db[remetente].nivel || 1) * 0.15);
      const baseCaca = blocos * crypto.randomInt(250, 600);
      let multMasc = 1;
      if ((db[remetente].mascaras || 0) > 0) { db[remetente].mascaras -= 1; multMasc = 1.4; msgRetorno += '\n🗿 *Máscara de Pedra* (+40%)!'; }
      const sangueCacado = Math.floor(baseCaca * nivelMult * multMasc);
      db[remetente].sangue = (db[remetente].sangue || 0) + sangueCacado;
      salvarDbRapido(db);
      msgRetorno += `\n🩸 *Você coletou +${sangueCacado.toLocaleString('pt-BR')} 🩸 nas terras distantes!*`;
    }
    await sock.sendMessage(from, { text: msgRetorno }, { quoted: msg });
  }
  const mencionados = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
  const respondido = msg.message?.extendedTextMessage?.contextInfo?.participant;
  const alvos = [...new Set([...mencionados, ...(respondido ? [respondido] : [])])];
  for (const alvo of alvos) {
    if (afkDb[alvo] && alvo !== remetente) {
      const mins = Math.floor((Date.now() - afkDb[alvo].inicio) / 60000);
      await sock.sendMessage(from, { text: `💤 *${afkDb[alvo].nome}* está ausente (há ${mins} min).\n📝 *Motivo:* ${afkDb[alvo].motivo}` }, { quoted: msg });
    }
  }
}

async function comandoAfk(sock, msg, comando, texto, from, remetente, nomeUsuario, responder, reagir, isDono, isSubdono) {
  const afkDb = lerAfk();
  if (comando === 'afklist' || comando === 'listaafk') {
    const lista = Object.entries(afkDb);
    if (!lista.length) return responder('💤 Nenhum vampiro está no modo AFK no momento.');
    const txt = lista.map(([jid, d], i) => {
      const m = Math.floor((Date.now() - (d.inicio || Date.now())) / 60000);
      return `*${i + 1}.* @${jid.split('@')[0]} (${d.nome}) — *${m} min* _(${d.motivo})_`;
    }).join('\n');
    return sock.sendMessage(from, { text: `💤 *VAMPIROS AUSENTES (${lista.length})*\n\n${txt}`, mentions: lista.map(x => x[0]) }, { quoted: msg });
  }
  if (comando === 'afkout' || comando === 'tirarafk') {
    if (!isDono && !isSubdono) return responder('🛡️ Apenas *Dono* ou *Subdono* podem remover alguém do AFK!');
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;
    if (!alvo || !afkDb[alvo]) return responder('❌ Marque um usuário que esteja no modo AFK!');
    delete afkDb[alvo]; salvarAfk(afkDb);
    return sock.sendMessage(from, { text: `✅ @${alvo.split('@')[0]} foi removido(a) do modo AFK pela moderação!`, mentions: [alvo] }, { quoted: msg });
  }
  if (comando !== 'afk' && comando !== 'ausente') return false;
  await reagir('💤');
  afkDb[remetente] = { nome: nomeUsuario, motivo: texto || 'Caçando nas sombras', inicio: Date.now() };
  salvarAfk(afkDb);
  await responder(`💤 *Modo Ausente (AFK) ativado!*\n📝 *Motivo:* ${afkDb[remetente].motivo}`);
  return true;
}
module.exports = { verificarAfk, comandoAfk };
