const { lerDbRapido, salvarDbRapido } = require('./cache_db');
const fs = require('fs');
function premiarSangueJogo(jid, min, max) {
  try {
    const dbP = './dados/usuarios.json';
    if (!fs.existsSync(dbP)) return 0;
    const db = JSON.parse(fs.readFileSync(dbP, 'utf8'));
    if (!db[jid]) return 0;
    const ganho = Math.floor(Math.random() * (max - min + 1)) + min;
    db[jid].sangue = (db[jid].sangue || 0) + ganho;
    salvarDbRapido(db);
    return ganho;
  } catch { return 0; }
}

const path = require('path');
const { execFileSync } = require('child_process');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

async function comandoNovidadesPack({ sock, from, remetente, msg, comando, responder, reagir }) {
  const cmds = ['efeito', 'figtexto', 'attp', 'impostor', 'duelo', 'encurtar', 'dicionario', 'significado', 'roletagrupo'];
  if (!cmds.includes(comando)) return false;

  const rawMsg = msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '';
  const arg = (rawMsg ? rawMsg.replace(/^\S+\s*/, '') : '').trim();
  const isGrupo = (from || '').endsWith('@g.us');
  const mentioned = msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
  const quoted = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const proto = 'https:/' + '/';

  // 1. *efeito [grave | estourado | esquilo | lento | robo] (respondendo a um áudio)
  if (comando === 'efeito') {
    const audioMsg = quoted?.audioMessage;
    const tipo = arg.toLowerCase();
    const filtros = {
      grave: 'asetrate=44100*0.78,aresample=44100',
      esquilo: 'asetrate=44100*1.35,aresample=44100',
      lento: 'atempo=0.75',
      estourado: 'acrusher=level_in=8:level_out=18:bits=8:mode=log:aa=1',
      robo: 'afftfilt=real=\'hypot(re,im)*sin(0)\':imag=\'hypot(re,im)*cos(0)\':win_size=512:overlap=0.75'
    };
    if (!audioMsg || !filtros[tipo]) {
      return responder('🎛️ *Responda a um áudio* com:\n• *' + '*efeito grave*\n• *' + '*efeito esquilo*\n• *' + '*efeito lento*\n• *' + '*efeito estourado*\n• *' + '*efeito robo*');
    }
    await reagir('🎛️');
    const id = Date.now();
    const inOgg = path.join('./dados', 'ef_in_' + id + '.ogg');
    const outMp3 = path.join('./dados', 'ef_out_' + id + '.mp3');
    try {
      const buf = await downloadMediaMessage({ key: msg.key, message: quoted }, 'buffer', {});
      fs.writeFileSync(inOgg, buf);
      execFileSync('ffmpeg', ['-y', '-i', inOgg, '-af', filtros[tipo], '-b:a', '96k', outMp3], { timeout: 15000 });
      await sock.sendMessage(from, { audio: fs.readFileSync(outMp3), mimetype: 'audio/mpeg', ptt: true }, { quoted: msg });
      return true;
    } catch (e) {
      return responder('❌ Erro ao aplicar efeito: ' + e.message);
    } finally {
      try { if (fs.existsSync(inOgg)) fs.unlinkSync(inOgg); } catch {}
      try { if (fs.existsSync(outMp3)) fs.unlinkSync(outMp3); } catch {}
    }
  }

  // 2. *figtexto / *attp [texto] — Gera figurinha de texto na hora via FFmpeg
  if (comando === 'figtexto' || comando === 'attp') {
    if (!arg) return responder('✍️ Digite o texto da figurinha! Ex: *' + '*figtexto Bom dia tropa!*');
    await reagir('🎨');
    const outWebp = path.join('./dados', 'ftxt_' + Date.now() + '.webp');
    const textoLimpo = arg.slice(0, 60).replace(/[':\\]/g, '');
    const linhas = textoLimpo.match(/.{1,16}(\s|$)/g)?.map(s => s.trim()).join('\n') || textoLimpo;
    try {
      execFileSync('ffmpeg', [
        '-y', '-f', 'lavfi', '-i', 'color=c=0x11111B:s=512x512:d=1',
        '-vf', `drawtext=text='${linhas}':fontcolor=0x00FFCC:fontsize=54:x=(w-text_w)/2:y=(h-text_h)/2:borderw=3:bordercolor=black`,
        '-vcodec', 'libwebp', '-lossless', '0', '-q:v', '80', outWebp
      ], { timeout: 10000 });
      await sock.sendMessage(from, { sticker: fs.readFileSync(outWebp) }, { quoted: msg });
      return true;
    } catch {
      return responder('❌ Não consegui renderizar a figurinha de texto agora.');
    } finally {
      try { if (fs.existsSync(outWebp)) fs.unlinkSync(outWebp); } catch {}
    }
  }

  // 3. *impostor @p1 @p2 @p3 — Sorteia impostor e envia palavra secreta no PV de cada jogador
  if (comando === 'impostor') {
    if (!isGrupo) return responder('🕵️ Esse jogo funciona apenas em grupos!');
    const jogadores = [...new Set([remetente, ...mentioned])];
    if (jogadores.length < 3) {
      return responder('🕵️ *JOGO DO IMPOSTOR*\nMarque pelo menos 2 amigos junto com você!\nEx: *' + '*impostor @amigo1 @amigo2 @amigo3*');
    }
    const palavras = ['Praia', 'Hospital', 'Escola', 'Avião', 'Cinema', 'Restaurante', 'Estádio de Futebol', 'Nave Espacial', 'Supermercado', 'Acampamento'];
    const palavraSecreta = palavras[Math.floor(Math.random() * palavras.length)];
    const idxImp = Math.floor(Math.random() * jogadores.length);

    for (let i = 0; i < jogadores.length; i++) {
      const jid = jogadores[i];
      const msgPv = i === idxImp
        ? '🕵️ *VOCÊ É O IMPOSTOR!* 🤫\nFinja que sabe qual é o lugar secreto sem ser descoberto!'
        : '🧑‍🚀 *VOCÊ É TRIPULANTE!*\n📍 O lugar secreto é: *' + palavraSecreta.toUpperCase() + '*\nDescubra quem está fingindo!';
      try { await sock.sendMessage(jid, { text: msgPv }); } catch {}
    }

    const listaMentions = jogadores.map(j => '@' + j.split('@')[0]).join(', ');
    return sock.sendMessage(from, {
      text: '🕵️ *PARTIDA DE IMPOSTOR INICIADA!*\n\n👥 *Jogadores:* ' + listaMentions + '\n📩 Olhem o *PV (Privado)* de vocês! Cada um já recebeu seu papel.\n🗣️ Façam 1 pergunta por rodada e votem no Impostor!',
      mentions: jogadores
    }, { quoted: msg });
  }

  // 4. *duelo @usuario — Duelo rápido PvP
  if (comando === 'duelo') {
    const alvo = mentioned[0];
    if (!alvo || alvo === remetente) return responder('⚔️ Marque alguém para duelar! Ex: *' + '*duelo @usuario*');
    const p1 = remetente.split('@')[0];
    const p2 = alvo.split('@')[0];
    const golpes = ['Crítico no peito (-65 HP)', 'Esquiva perfeita + Contra-ataque (-50 HP)', 'Combo relâmpago (-80 HP)', 'Golpe finalizador (-100 HP)'];
    const g1 = golpes[Math.floor(Math.random() * golpes.length)];
    const g2 = golpes[Math.floor(Math.random() * golpes.length)];
    const vencedor = Math.random() < 0.5 ? p1 : p2;

    return sock.sendMessage(from, {
      text:
        '⚔️ *ARENA DE DUELO*\n\n' +
        '🔴 @' + p1 + ' usou: _' + g1 + '_\n' +
        '🔵 @' + p2 + ' usou: _' + g2 + '_\n\n' +
        '🏆 *VENCEDOR:* *@' + vencedor + '*! 🔥',
      mentions: [remetente, alvo]
    }, { quoted: msg });
  }

  // 5. *encurtar [url]
  if (comando === 'encurtar') {
    if (!arg || !arg.startsWith('http')) return responder('🔗 Envie um link válido! Ex: *' + '*encurtar https://google.com*');
    try {
      const u = proto + 'is' + '.gd/create.php?format=simple&url=' + encodeURIComponent(arg);
      const curto = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '8', u], { encoding: 'utf8' }).trim();
      if (curto.startsWith('http')) return responder('🔗 *LINK ENCURTADO:*\n\n' + curto);
    } catch {}
    return responder('❌ Não consegui encurtar esse link agora.');
  }

  // 6. *dicionario / *significado [palavra]
  if (comando === 'dicionario' || comando === 'significado') {
    if (!arg) return responder('📖 Digite a palavra! Ex: *' + '*significado efêmero*');
    try {
      const u = proto + 'api.dicionario-aberto' + '.net/word/' + encodeURIComponent(arg.toLowerCase());
      const out = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '8', u], { encoding: 'utf8' });
      const j = JSON.parse(out || '[]');
      const xml = j?.[0]?.xml || '';
      const def = xml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (def) {
        return responder('📖 *DICIONÁRIO — ' + arg.toUpperCase() + '*\n\n' + def.slice(0, 450));
      }
    } catch {}
    return responder('❌ Não encontrei o significado de *"' + arg + '"* no dicionário.');
  }

  // 7. *roletagrupo — Sorteia 1 membro aleatório do grupo
  if (comando === 'roletagrupo') {
    if (!isGrupo) return responder('🎲 Use esse comando dentro de um grupo!');
    try {
      const meta = await sock.groupMetadata(from);
      const parts = (meta.participants || []).map(p => p.id);
      const escolhido = parts[Math.floor(Math.random() * parts.length)];
      const motivo = arg ? ('\n🎯 *Motivo:* ' + arg) : '';
      return sock.sendMessage(from, {
        text: '🎲 *ROLETA DO GRUPO*' + motivo + '\n\n👉 O escolhido foi: *@' + escolhido.split('@')[0] + '*!',
        mentions: [escolhido]
      }, { quoted: msg });
    } catch {
      return responder('❌ Não consegui sortear um membro agora.');
    }
  }

  return false;
}

module.exports = { comandoNovidadesPack };
