const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const { execFile } = require('child_process');
let _idxDetKey = 0;

function gerarCasoDetetiveIA() {
  return new Promise((resolve) => {
    const keys = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || process.env.API_KEY || '')
      .split(',').map(k => k.trim()).filter(Boolean);
    if (!keys.length) return resolve(null);

    const prompt =
      'Crie um enigma policial curto (máx 6 linhas) de mistério vampírico/gótico com exatamente 4 suspeitos numerados (*1. Nome:*, *2. Nome:*, *3. Nome:*, *4. Nome:*), onde APENAS UM entra em contradição lógica clara com a cena do crime. ' +
      'Responda EXATAMENTE neste formato JSON puro sem markdown: {"enigma":"texto com os 4 suspeitos","culpado":"1","motivo":"explicação curta de 1 linha"}';

    const proto = 'https:' + '//';
    const key = keys[_idxDetKey++ % keys.length];
    const url = proto + 'generativelanguage.googleapis.' + 'com/v1beta/models/gemini-2.5-flash:generateContent?key=' + key;
    const payload = JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] });

    execFile('curl', ['-4', '-s', '-k', '--max-time', '10', '-H', 'Content-Type: application/json', '-X', 'POST', '-d', payload, url], { timeout: 12000 }, (err, stdout) => {
      if (err) return resolve(null);
      try {
        const j = JSON.parse(String(stdout || '{}'));
        const txt = (j?.candidates?.[0]?.content?.parts?.[0]?.text || '').replace(/```json|```/g, '').trim();
        const obj = JSON.parse(txt);
        if (obj?.enigma && ['1', '2', '3', '4'].includes(String(obj.culpado)) && obj?.motivo) {
          return resolve({ enigma: obj.enigma, culpado: String(obj.culpado), motivo: obj.motivo });
        }
      } catch {}
      resolve(null);
    });
  });
}

const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

const PATAMARES_PASSE = [
  { nv: 1, xpReq: 500,    nome: '🩸 +25.000 Sangue', tipo: 'sangue', val: 25000 },
  { nv: 2, xpReq: 1500,   nome: '📕 +1 Bíblia do Rei', tipo: 'biblia', val: 1 },
  { nv: 3, xpReq: 3500,   nome: '🩸 +100.000 Sangue', tipo: 'sangue', val: 100000 },
  { nv: 4, xpReq: 7000,   nome: '👑 +1 Coroa Vazia', tipo: 'coroa', val: 1 },
  { nv: 5, xpReq: 12000,  nome: '🩸 +500.000 Sangue', tipo: 'sangue', val: 500000 },
  { nv: 6, xpReq: 20000,  nome: '👑 +2 Coroas Vazias', tipo: 'coroa', val: 2 },
  { nv: 7, xpReq: 35000,  nome: '🩸 +2.500.000 Sangue', tipo: 'sangue', val: 2500000 },
  { nv: 8, xpReq: 55000,  nome: '🏆 Título: Lenda da Temporada 👑', tipo: 'titulo', val: 'Lenda da Temporada 👑' }
];

const CASOS_DETETIVE = [
  {
    enigma: 'Um cálice de sangue sumiu do salão às 00:00.\n• *1. Viktor:* Estava dormindo no caixão desde às 22h.\n• *2. Lilith:* Disse que viu a lua cheia pela janela sem nuvens (mas choveu a noite toda!).\n• *3. Damien:* Estava afiando sua espada no pátio.\n• *4. Selene:* Estava lendo na biblioteca.',
    culpado: '2',
    motivo: 'Lilith mentiu sobre ver a lua cheia durante uma tempestade!'
  },
  {
    enigma: 'O cofre do clã foi aberto sem arrombamento.\n• *1. Marcus:* Perdeu sua chave ontem na floresta.\n• *2. Elena:* Nunca entrou na sala do cofre.\n• *3. Julian:* Disse que passou a noite inteira na taberna, mas suas botas estavam cheias de lama do porão do cofre.\n• *4. Nora:* Estava caçando na cidade.',
    culpado: '3',
    motivo: 'Julian tinha lama exclusiva do porão do cofre nas botas!'
  },
  {
    enigma: 'Alguém sabotou a poção do Alquimista.\n• *1. Kael:* É alérgico a ervas sombrias e nem chega perto do laboratório.\n• *2. Vespera:* Estava treinando na arena com testemunhas.\n• *3. Orin:* Disse que só entrou para pegar água, mas suas mãos estavam manchadas de tinta roxa do frasco quebrado.\n• *4. Lyra:* Estava dormindo.',
    culpado: '3',
    motivo: 'Orin estava com as mãos manchadas da tinta roxa do frasco sabotado!'
  }
];

const DETETIVES_ATIVOS = new Map();

async function comandoPasseDetetive({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo || '*';

  // 1. PASSE DE TEMPORADA (*passe | *resgatarpasse)
  if (comando === 'passe' || comando === 'resgatarpasse') {
    const db = lerDb();
    if (!db[remetente]) return responder('❌ Crie seu perfil primeiro!');
    const u = db[remetente];
    if (!Array.isArray(u.passeResgatados)) u.passeResgatados = [];
    const xpAtual = u.xp || 0;

    if (comando === 'passe') {
      const linhas = PATAMARES_PASSE.map(pt => {
        const resg = u.passeResgatados.includes(pt.nv);
        const disp = !resg && xpAtual >= pt.xpReq;
        const st = resg ? '✅' : disp ? '🎁' : '🔒';
        return st + ' *Patamar ' + pt.nv + '* (' + fmtNum(pt.xpReq) + ' XP) ➔ ' + pt.nome;
      });
      return responder(
        '🎟️ *PASSE DE TEMPORADA VAMPÍRICA*\n' +
        '⭐ *Seu XP atual:* *' + fmtNum(xpAtual) + ' XP*\n\n' +
        linhas.join('\n') + '\n\n' +
        '👉 Resgate os patamares liberados com *' + p + 'resgatarpasse*!'
      );
    }

    let qtd = 0;
    const ganhos = [];
    for (const pt of PATAMARES_PASSE) {
      if (!u.passeResgatados.includes(pt.nv) && xpAtual >= pt.xpReq) {
        u.passeResgatados.push(pt.nv);
        qtd++;
        ganhos.push(pt.nome);
        if (pt.tipo === 'sangue') u.sangue = (u.sangue || 0) + pt.val;
        if (pt.tipo === 'biblia') u.biblias = (u.biblias || 0) + pt.val;
        if (pt.tipo === 'coroa') u.coroas = Math.min(5, (u.coroas || 0) + pt.val);
        if (pt.tipo === 'titulo') {
          if (!Array.isArray(u.titulosObtidos)) u.titulosObtidos = [];
          if (!u.titulosObtidos.includes(pt.val)) u.titulosObtidos.push(pt.val);
          u.titulo = pt.val;
        }
      }
    }
    if (!qtd) return responder('ℹ️ Nenhum novo patamar disponível no momento! Ganhe mais XP jogando e caçando.');
    salvarDb(db);
    return responder('🎉🎟️ *PASSE RESGATADO (' + qtd + ' recompensa(s)):*\n• ' + ganhos.join('\n• '));
  }

  // 2. MISTÉRIO DO DETETIVE (*detetive | *acusar [1-4])
  if (comando === 'detetive' || comando === 'acusar') {
    if (comando === 'detetive') {
      const c = (await gerarCasoDetetiveIA()) || CASOS_DETETIVE[crypto.randomInt(0, CASOS_DETETIVE.length)];
      DETETIVES_ATIVOS.set(from, { ...c, expira: Date.now() + 30000 });
      return responder('🕵️‍♂️🔍 *CASO DE INVESTIGAÇÃO (30s)!*\n\n' + c.enigma + '\n\n👉 Quem é o culpado? Responda com *' + p + 'acusar [1 a 4]*!');
    }

    const ativo = DETETIVES_ATIVOS.get(from);
    if (!ativo || Date.now() > ativo.expira) {
      DETETIVES_ATIVOS.delete(from);
      return responder('⏳ Nenhum caso ativo ou o tempo acabou! Inicie com *' + p + 'detetive*.');
    }
    const chute = String(args[0] || '').trim();
    if (!['1', '2', '3', '4'].includes(chute)) return responder('🔍 Digite um número de *1 a 4*! Ex: *' + p + 'acusar 2*');

    if (chute !== ativo.culpado) return responder('❌ Suspeito inocente! Continue investigando antes que o tempo acabe!');

    DETETIVES_ATIVOS.delete(from);
    const db = lerDb();
    if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    db[remetente].sangue = (db[remetente].sangue || 0) + 2500;
    db[remetente].xp = (db[remetente].xp || 0) + 150;
    salvarDb(db);

    return sock.sendMessage(from, {
      text: '🕵️‍♂️🎉 *CASO RESOLVIDO POR @' + remetente.split('@')[0] + '!*\n💡 *Prova:* ' + ativo.motivo + '\n🩸 *Recompensa:* *+2.500 🩸* e *+150 XP*!',
      mentions: [remetente]
    }, { quoted: msg });
  }

  return false;
}

module.exports = { comandoPasseDetetive };
