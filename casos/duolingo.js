const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { exec } = require('child_process');
const fs = require('fs');
const config = require('../config');
const { perguntarIA } = require('./chaves_ia');

const desafiosTexto = {};
const missoesVoz = {};
const idsVozDuo = new Map();
const sessoesProf = {};
const historicoFrases = [];

const IDIOMAS = {
  en: 'Inglês', es: 'Espanhol', de: 'Alemão', fr: 'Francês',
  it: 'Italiano', jp: 'Japonês', no: 'Norueguês', la: 'Latim',
  ko: 'Coreano', zh: 'Chinês (Mandarim)', ar: 'Árabe'
};

const DIFICULDADES = {
  facil: { label: 'Nível 1 (Iniciante) 🟢', premio: 250, voz: 450, desc: 'NÍVEL 1 ABSOLUTO: frase muito simples e curta de 3 a 5 palavras básicas (ex: "Eu gosto de café", "Bom dia amigo", "O gato é preto")' },
  medio: { label: 'Nível 2 (Intermediário) 🟡', premio: 550, voz: 900, desc: 'NÍVEL 2 INTERMEDIÁRIO: frase cotidiana de 6 a 10 palavras com verbos no passado ou futuro' },
  dificil: { label: 'Nível 3 (Avançado) 🔴', premio: 1100, voz: 1800, desc: 'NÍVEL 3 AVANÇADO: frase complexa, expressão idiomática ou trava-língua natural' }
};

function diaStr(offset = 0) {
  return new Date(Date.now() - offset * 86400000).toLocaleDateString('pt-BR', { timeZone: 'America/Manaus' });
}

function registrarVitoriaDuo(remetente, premioBase) {
  const arq = './dados/usuarios.json';
  const db = fs.existsSync(arq) ? JSON.parse(fs.readFileSync(arq)) : {};
  if (!db[remetente]) return { total: premioBase, streak: 1, bonusMsg: '' };

  const u = db[remetente];
  const hoje = diaStr(0), ontem = diaStr(1);
  u.duoStreak = u.duoStreak || 0;
  u.duoTotal = (u.duoTotal || 0) + 1;
  let bonusMsg = '', extra = 0;

  if (u.duoUltimoDia !== hoje) {
    u.duoStreak = (u.duoUltimoDia === ontem) ? u.duoStreak + 1 : 1;
    u.duoUltimoDia = hoje;
    const marcos = {
      3: { sangue: 1000, xp: 300 },
      7: { sangue: 3000, xp: 800 },
      15: { sangue: 8000, xp: 2000 },
      30: { sangue: 20000, xp: 5000, titulo: 'Poliglota Imortal 🦉' }
    };
    if (marcos[u.duoStreak]) {
      const m = marcos[u.duoStreak];
      extra = m.sangue;
      u.xp = (u.xp || 0) + m.xp;
      while (u.xp >= (u.nivel || 1) * 100) { u.xp -= (u.nivel || 1) * 100; u.nivel = (u.nivel || 1) + 1; }
      bonusMsg = '\n🔥 *MARCO DE ' + u.duoStreak + ' DIAS!* (+' + m.sangue + ' 🩸 e +' + m.xp + ' XP)';
      if (m.titulo) {
        if (!Array.isArray(u.titulosObtidos)) u.titulosObtidos = [];
        if (!u.titulosObtidos.includes(m.titulo)) { u.titulosObtidos.push(m.titulo); u.titulo = m.titulo; }
        bonusMsg += '\n🏆 *TÍTULO:* ' + m.titulo + '!';
      }
    }
  }
  const total = premioBase + extra;
  u.sangue = (u.sangue || 0) + total;
  fs.writeFileSync(arq, JSON.stringify(db, null, 2));
  return { total, streak: u.duoStreak, bonusMsg };
}

async function comandosDuolingo(sock, msg, comando, args, texto, from, remetente, responder, reagir) {
  const p = config.prefixo;

  if (comando === 'duoidiomas') {
    const lista = Object.entries(IDIOMAS).map(([k, v]) => '• `' + k + '` — *' + v + '*').join('\n');
    return responder('🌍 *IDIOMAS DISPONÍVEIS:*\n\n' + lista + '\n\n👉 Ex: *' + p + 'duolingo no facil* | *' + p + 'duovoz ko medio* | *' + p + 'professor de*');
  }

  if (comando === 'duostatus') {
    const db = fs.existsSync('./dados/usuarios.json') ? JSON.parse(fs.readFileSync('./dados/usuarios.json')) : {};
    const u = db[remetente] || {};
    return responder('🦉 *PERFIL DUOLINGO*\n\n🔥 *Ofensiva:* ' + (u.duoStreak || 0) + ' dia(s)\n✅ *Lições:* ' + (u.duoTotal || 0) + '\n🏆 *Marcos:* 3d (+1.000) | 7d (+3.000) | 15d (+8.000) | 30d (+20.000 🩸)');
  }

  if (comando === 'professor' || comando === 'prof') {
    const cod = (args[0] || '').toLowerCase();
    if (!IDIOMAS[cod]) {
      return responder('🎓 *PROFESSOR PARTICULAR DE IDIOMAS*\nEscolha um idioma para praticar conversação e pronúncia por texto ou áudio:\n\n' +
        Object.entries(IDIOMAS).map(([k, v]) => '`' + k + '` (' + v + ')').join(' | ') +
        '\n\n👉 Ex: *' + p + 'professor de* (para encerrar: *' + p + 'sairprof*)');
    }
    sessoesProf[remetente] = { idioma: IDIOMAS[cod], cod };
    await reagir('🎓');
    return responder('🎓 *Modo Professor de ' + IDIOMAS[cod] + ' ATIVADO!*\n\nPode mandar *mensagens escritas* ou *áudios* falando em *' + IDIOMAS[cod] + '* que eu vou avaliar sua gramática, pronúncia e entonação!\n_(Use *' + p + 'sairprof* quando quiser encerrar)_');
  }

  if (comando === 'sairprof') {
    delete sessoesProf[remetente];
    return responder('🎓 Sessão com o Professor encerrada!');
  }

  if (comando === 'duolingo') {
    const cod = (args[0] || 'en').toLowerCase();
    const difKey = (args[1] || 'facil').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const idioma = IDIOMAS[cod] || 'Inglês';
    const dif = DIFICULDADES[difKey] || DIFICULDADES.facil;

    await reagir('⏳');
    try {
      const evitar = historicoFrases.slice(-25).join(' ; ');
      const prompt = 'Gere 1 frase totalmente inédita em ' + idioma + ' (' + dif.desc + '). ' +
        (evitar ? 'PROIBIDO repetir qualquer uma destas frases: [' + evitar + ']. ' : '') +
        'Se o idioma usar alfabeto não-latino (Japonês, Coreano, Chinês, Árabe), coloque a pronúncia romanizada entre parênteses. ' +
        'Responda EXATAMENTE no formato: FRASE_ESTRANGEIRA|TRADUCAO_PORTUGUES';
      const raw = await perguntarIA(prompt);
      const [frase, trad] = raw.split('|').map(s => s.trim());
      if (!frase || !trad) throw new Error();

      historicoFrases.push(frase);
      if (historicoFrases.length > 40) historicoFrases.shift();
      desafiosTexto[from] = { trad, idioma, premio: dif.premio };

      return responder('🦉 *DUOLINGO — ' + idioma.toUpperCase() + '*\n📊 *' + dif.label + '* | 💰 *+' + dif.premio + ' 🩸*\n\n🗣️ *Traduza:* "' + frase + '"\n👉 Responda com *' + p + 'duo sua tradução*');
    } catch { return responder('❌ Tente novamente *' + p + 'duolingo*!'); }
  }

  if (comando === 'duo') {
    const d = desafiosTexto[from];
    if (!d) return responder('🦉 Use *' + p + 'duolingo [idioma] [facil/medio/dificil]* primeiro!');
    if (!texto) return responder('👉 Use: *' + p + 'duo sua tradução*');
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').trim();
    const usr = norm(texto), gab = norm(d.trad);
    if (usr === gab || (gab.includes(usr) && usr.length >= Math.floor(gab.length * 0.55))) {
      delete desafiosTexto[from];
      const res = registrarVitoriaDuo(remetente, d.premio);
      await sock.sendMessage(from, { text: '🦉 *CERTÍSSIMO!* @' + remetente.split('@')[0] + ' ("_' + d.trad + '_")\n💰 *+' + res.total + ' 🩸* | 🔥 *' + res.streak + ' dia(s)*' + res.bonusMsg, mentions: [remetente] }, { quoted: msg });
      return true;
    }
    return responder('❌ Quase! Dica: começa com *"' + d.trad.slice(0, 4) + '..."*');
  }

  if (comando === 'duovoz' || comando === 'pronuncia') {
    const cod = (args[0] || 'en').toLowerCase();
    const difKey = (args[1] || 'facil').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const idioma = IDIOMAS[cod] || 'Inglês';
    const dif = DIFICULDADES[difKey] || DIFICULDADES.facil;

    await reagir('⏳');
    try {
      const evitar = historicoFrases.slice(-25).join(' ; ');
      const prompt = 'Gere 1 frase totalmente inédita em ' + idioma + ' (' + dif.desc + ') para treino de pronúncia falada. ' +
        (evitar ? 'PROIBIDO repetir estas frases: [' + evitar + ']. ' : '') +
        'Responda EXATAMENTE no formato: FRASE_NO_IDIOMA|TRADUCAO_PORTUGUES';
      const raw = await perguntarIA(prompt);
      const [frase, trad] = raw.split('|').map(s => s.trim());
      if (!frase || !trad) throw new Error();

      historicoFrases.push(frase);
      if (historicoFrases.length > 40) historicoFrases.shift();
      const missao = { frase, trad, idioma, premio: dif.voz };
      missoesVoz[from] = missao;

      const sent = await sock.sendMessage(from, {
        text: '🎙️ *DUOVOZ — ' + idioma.toUpperCase() + '*\n📊 *' + dif.label + '* | 💰 até *+' + dif.voz + ' 🩸*\n\n🗣️ *Fale em voz alta:* "' + frase + '"\n📝 _(' + trad + ')_\n\n👉 *Responda ESTA mensagem com um ÁUDIO!*'
      }, { quoted: msg });
      if (sent?.key?.id) idsVozDuo.set(sent.key.id, missao);
      return true;
    } catch { return responder('❌ Tente novamente *' + p + 'duovoz*!'); }
  }

  return false;
}

async function processarInteracaoProfessor(sock, msg, from, remetente, body) {
  const prof = sessoesProf[remetente];
  if (!prof) return false;
  if (body && body.startsWith(config.prefixo)) return false;

  const aud = msg.message?.audioMessage;
  if (!aud && !body) return false;

  await sock.sendMessage(from, { react: { text: '🎓', key: msg.key } });
  const id = Date.now(), inF = './dados/prof_in_' + id + '.ogg', wavF = './dados/prof_out_' + id + '.wav';

  try {
    if (aud) {
      const buf = await downloadMediaMessage(msg, 'buffer', {});
      fs.writeFileSync(inF, buf);
      await new Promise((res, rej) => exec('ffmpeg -y -i ' + inF + ' -t 20 -ar 16000 -ac 1 ' + wavF, (e) => e ? rej(e) : res()));
      const b64 = fs.readFileSync(wavF).toString('base64');
      const prompt = 'Você é um professor particular nativo de ' + prof.idioma + '. Ouça o áudio do aluno brasileiro e avalie em português de forma clara e motivadora: 1) O que você entendeu; 2) Pronúncia e entonação (nota de 0 a 10); 3) Como falar de forma ainda mais natural + uma pergunta curta em ' + prof.idioma + ' para continuar praticando.';
      const resp = await perguntarIA(prompt, { mime_type: 'audio/wav', data: b64 }, 'professor');
      await sock.sendMessage(from, { text: '🎓 *Professor (' + prof.idioma + '):*\n\n' + resp }, { quoted: msg });
    } else {


cat << 'EOF' >> casos/duolingo.js
      const prompt = 'Você é um professor particular nativo de ' + prof.idioma + '. O aluno escreveu: "' + body + '". Corrija eventuais erros de gramática em português, mostre a forma natural em ' + prof.idioma + ' e faça uma pergunta curta em ' + prof.idioma + ' para continuar praticando.';
      const resp = await perguntarIA(prompt, null, 'professor');
      await sock.sendMessage(from, { text: '🎓 *Professor (' + prof.idioma + '):*\n\n' + resp }, { quoted: msg });
    }
    return true;
  } catch { return false; } finally {
    if (fs.existsSync(inF)) fs.unlinkSync(inF);
    if (fs.existsSync(wavF)) fs.unlinkSync(wavF);
  }
}

async function verificarAudioDuolingo(sock, msg, from, remetente) {
  const aud = msg.message?.audioMessage;
  if (!aud) return false;
  const ctx = msg.message?.extendedTextMessage?.contextInfo;
  const quotedId = ctx?.stanzaId;
  const missao = (quotedId && idsVozDuo.get(quotedId)) || missoesVoz[from];
  if (!missao) return false;

  const id = Date.now(), inF = './dados/duo_in_' + id + '.ogg', wavF = './dados/duo_out_' + id + '.wav';
  try {
    await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } });
    const buf = await downloadMediaMessage(msg, 'buffer', {});
    fs.writeFileSync(inF, buf);
    await new Promise((res, rej) => exec('ffmpeg -y -i ' + inF + ' -t 15 -ar 16000 -ac 1 ' + wavF, (e) => e ? rej(e) : res()));
    const b64 = fs.readFileSync(wavF).toString('base64');
    const prompt = 'Avalie a pronúncia em ' + missao.idioma + ' da frase "' + missao.frase + '". Responda EXATAMENTE: NOTA|FEEDBACK_CURTO (NOTA de 0 a 100).';
    const resp = await perguntarIA(prompt, { mime_type: 'audio/wav', data: b64 });
    const [notaStr, ...resto] = resp.split('|');
    const nota = Math.min(100, Math.max(0, parseInt(notaStr) || 0));
    const feedback = resto.join('|').trim() || 'Avaliado!';

    if (nota >= 65) {
      delete missoesVoz[from];
      if (quotedId) idsVozDuo.delete(quotedId);
      const res = registrarVitoriaDuo(remetente, Math.max(50, Math.floor(missao.premio * (nota / 100))));
      await sock.sendMessage(from, { text: '🎙️ *PRONÚNCIA APROVADA (' + nota + '%)* ✅\n💬 _' + feedback + '_\n💰 *+' + res.total + ' 🩸* | 🔥 *' + res.streak + ' dia(s)*' + res.bonusMsg, mentions: [remetente] }, { quoted: msg });
    } else {
      await sock.sendMessage(from, { text: '🎙️ *TENTE DE NOVO (' + nota + '%)* ❌\n🗣️ "' + missao.frase + '"\n💬 _' + feedback + '_' }, { quoted: msg });
    }
    return true;
  } catch { return false; } finally {
    if (fs.existsSync(inF)) fs.unlinkSync(inF);
    if (fs.existsSync(wavF)) fs.unlinkSync(wavF);
  }
}

module.exports = { comandosDuolingo, verificarAudioDuolingo, processarInteracaoProfessor };
