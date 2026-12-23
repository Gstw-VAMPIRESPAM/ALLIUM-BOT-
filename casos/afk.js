const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const caminhoAfk = './dados/afk.json';
const caminhoDb = './dados/usuarios.json';

function lerAfk() {
  if (!fs.existsSync(caminhoAfk)) fs.writeFileSync(caminhoAfk, JSON.stringify({}));
  return JSON.parse(fs.readFileSync(caminhoAfk));
}

function salvarAfk(dados) {
  fs.writeFileSync(caminhoAfk, JSON.stringify(dados, null, 2));
}

async function verificarAfk(sock, msg, from, remetente, nomeUsuario) {
  const afkDb = lerAfk();

  if (afkDb[remetente] && !msg?.key?.fromMe && (Date.now() - (afkDb[remetente].desde || 0) > 4000) && comando !== "afk") {
    const minsFora = Math.floor((Date.now() - afkDb[remetente].inicio) / 60000);
    delete afkDb[remetente];
    salvarAfk(afkDb);

    let msgRetorno = '🦇 *Bem-vindo(a) de volta, ' + nomeUsuario + '!* Seu modo ausente foi desativado (' + minsFora + ' min fora).';

    if (fs.existsSync(caminhoDb)) {
      const db = JSON.parse(fs.readFileSync(caminhoDb));
      if (db[remetente] && minsFora >= 2) {
        const blocos = Math.min(288, Math.floor(minsFora / 5) || 1);
        const nivelMult = 1 + ((db[remetente].nivel || 1) * 0.15);
        const baseCaca = blocos * crypto.randomInt(250, 600);
        const sangueCacado = Math.floor(baseCaca * nivelMult);
        db[remetente].sangue += sangueCacado;

        if (!Array.isArray(db[remetente].titulosObtidos)) db[remetente].titulosObtidos = [];
        if (minsFora >= 360 && !db[remetente].titulosObtidos.includes('Andarilho das Sombras 🌑')) {
          db[remetente].titulosObtidos.push('Andarilho das Sombras 🌑');
          msgRetorno += '\n\n🏅 *CONQUISTA DESBLOQUEADA:* *Andarilho das Sombras 🌑* (ficou +6h nas terras distantes)!';
        }

        fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2));
        msgRetorno += '\n\n🩸 *Você obteve +' + sangueCacado.toLocaleString('pt-BR') + ' 🩸 Gotas de Sangue durante sua caçada nas terras distantes!*';
      }
    }

    await sock.sendMessage(from, { text: msgRetorno }, { quoted: msg });
  }

  const mencionados = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
  const respondido = msg.message?.extendedTextMessage?.contextInfo?.participant;
  const alvos = [...new Set([...mencionados, ...(respondido ? [respondido] : [])])];

  for (const alvo of alvos) {
    if (afkDb[alvo] && alvo !== remetente) {
      const mins = Math.floor((Date.now() - afkDb[alvo].inicio) / 60000);
      await sock.sendMessage(from, {
        text: '💤 *' + afkDb[alvo].nome + '* está ausente nas terras distantes (há ' + mins + ' min).\n📝 *Motivo:* ' + afkDb[alvo].motivo
      }, { quoted: msg });
    }
  }
}

async function comandoAfk(sock, msg, comando, texto, from, remetente, nomeUsuario, responder, reagir) {
  if (comando !== 'afk' && comando !== 'ausente') return false;
  await reagir('🧄');
  const afkDb = lerAfk();
  afkDb[remetente] = { nome: nomeUsuario, motivo: texto || 'Caçando nas sombras', inicio: Date.now() };
  salvarAfk(afkDb);

  const temPerfil = fs.existsSync(caminhoDb) && JSON.parse(fs.readFileSync(caminhoDb))[remetente];
  const extra = temPerfil ? '\n🩸 Como você possui perfil, irá coletando sangue pelas terras distantes enquanto estiver fora!' : '';
  await responder('💤 *Modo Ausente (AFK) ativado!*\n📝 *Motivo:* ' + afkDb[remetente].motivo + extra);
  return true;
}

module.exports = { verificarAfk, comandoAfk };
