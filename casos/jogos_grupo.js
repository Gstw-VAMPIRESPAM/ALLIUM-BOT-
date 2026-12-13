const AKI_DB = [
  { nome: 'Naruto Uzumaki', real: false, anime: true, game: false, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Goku', real: false, anime: true, game: false, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Luffy', real: false, anime: true, game: false, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Gojo Satoru', real: false, anime: true, game: false, mulher: false, oculos: true, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Harry Potter', real: false, anime: false, game: false, mulher: false, oculos: true, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Homem-Aranha', real: false, anime: false, game: false, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Batman', real: false, anime: false, game: false, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: false },
  { nome: 'Coringa', real: false, anime: false, game: false, mulher: false, oculos: false, heroi: false, vilao: true, brasil: false, youtube: false, animal: false, poder: false },
  { nome: 'Mario', real: false, anime: false, game: true, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Sonic', real: false, anime: false, game: true, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: true, poder: true },
  { nome: 'Pikachu', real: false, anime: true, game: true, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: true, poder: true },
  { nome: 'Steve (Minecraft)', real: false, anime: false, game: true, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: false },
  { nome: 'Kratos', real: false, anime: false, game: true, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Neymar Jr.', real: true, anime: false, game: false, mulher: false, oculos: false, heroi: false, vilao: false, brasil: true, youtube: false, animal: false, poder: false },
  { nome: 'Cristiano Ronaldo', real: true, anime: false, game: false, mulher: false, oculos: false, heroi: false, vilao: false, brasil: false, youtube: false, animal: false, poder: false },
  { nome: 'Felipe Neto', real: true, anime: false, game: false, mulher: false, oculos: true, heroi: false, vilao: false, brasil: true, youtube: true, animal: false, poder: false },
  { nome: 'Alanzoka', real: true, anime: false, game: false, mulher: false, oculos: false, heroi: false, vilao: false, brasil: true, youtube: true, animal: false, poder: false },
  { nome: 'Anitta', real: true, anime: false, game: false, mulher: true, oculos: false, heroi: false, vilao: false, brasil: true, youtube: false, animal: false, poder: false },
  { nome: 'Mulher-Maravilha', real: false, anime: false, game: false, mulher: true, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: true },
  { nome: 'Velma', real: false, anime: false, game: false, mulher: true, oculos: true, heroi: true, vilao: false, brasil: false, youtube: false, animal: false, poder: false },
  { nome: 'Bob Esponja', real: false, anime: false, game: false, mulher: false, oculos: false, heroi: true, vilao: false, brasil: false, youtube: false, animal: true, poder: false }
];
const AKI_Q = [
  { key: 'real', t: 'Seu personagem existe na vida real?' },
  { key: 'mulher', t: 'Seu personagem é do sexo feminino?' },
  { key: 'anime', t: 'Seu personagem é de anime ou mangá?' },
  { key: 'game', t: 'Seu personagem é famoso por videogames?' },
  { key: 'brasil', t: 'Seu personagem é brasileiro(a)?' },
  { key: 'youtube', t: 'Seu personagem é YouTuber ou Streamer?' },
  { key: 'oculos', t: 'Seu personagem usa óculos?' },
  { key: 'heroi', t: 'Seu personagem é um herói?' },
  { key: 'vilao', t: 'Seu personagem é um vilão?' },
  { key: 'animal', t: 'Seu personagem é um animal ou criatura?' },
  { key: 'poder', t: 'Seu personagem tem superpoderes?' }
];

const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { perguntarIA } = require('./chaves_ia');

const velhas = {};
const forcas = {};
const quizzes = {};
const akinators = {};

const palavrasForca = [
  { p: 'VAMPIRO', d: 'Criatura da noite que bebe sangue' },
  { p: 'MORCEGO', d: 'Único mamífero voador' },
  { p: 'CASTELO', d: 'Moradia medieval de condes e reis' },
  { p: 'ALHO', d: 'Tempero que afasta vampiros' },
  { p: 'ECLIPSE', d: 'Quando a Lua cobre o Sol' },
  { p: 'DIAMANTE', d: 'Pedra preciosa mais valiosa' },
  { p: 'LABIRINTO', d: 'Lugar cheio de caminhos sem saída' },
  { p: 'FANTASMA', d: 'Assombração transparente' }
];

function renderVelha(t) {
  const nums = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣'];
  const c = (i) => t[i] === 'X' ? '❌' : (t[i] === 'O' ? '⭕' : nums[i]);
  return c(0) + c(1) + c(2) + '\n' + c(3) + c(4) + c(5) + '\n' + c(6) + c(7) + c(8);
}

function checarVitoriaVelha(t) {
  const linhas = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  for (const [a,b,c] of linhas) if (t[a] && t[a] === t[b] && t[a] === t[c]) return t[a];
  return t.every(Boolean) ? 'EMPATE' : null;
}

async function comandosJogosGrupo(sock, msg, comando, args, texto, from, remetente, responder, reagir) {
  const consulta = typeof texto !== "undefined" ? texto : (Array.isArray(args) ? args.join(" ") : "");
  const p = config.prefixo;

  if (comando === 'velha') {
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const adv = ctx?.mentionedJid?.[0] || ctx?.participant;
    if (!adv || adv === remetente) return responder('❌ Marque ou responda alguém! Ex: *' + p + 'velha @usuario*');
    velhas[from] = { p1: remetente, p2: adv, vez: remetente, tab: Array(9).fill(null) };
    await reagir('❌');
    await sock.sendMessage(from, {
      text: '❌⭕ *JOGO DA VELHA INICIADO!*\n\n❌ @' + remetente.split('@')[0] + '\n⭕ @' + adv.split('@')[0] + '\n\n' + renderVelha(velhas[from].tab) + '\n\n👉 Vez de @' + remetente.split('@')[0] + ' (*' + p + 'jogar 1* a *9*)',
      mentions: [remetente, adv]
    }, { quoted: msg });
    return true;
  }

  if (comando === 'jogar') {
    const j = velhas[from];
    if (!j) return responder('❌ Nenhum Jogo da Velha ativo! Use *' + p + 'velha @usuario*.');
    if (remetente !== j.vez) return responder('⏳ Não é a sua vez!');
    const pos = parseInt(args[0]) - 1;
    if (isNaN(pos) || pos < 0 || pos > 8 || j.tab[pos]) return responder('❌ Escolha uma casa livre de *1 a 9*!');
    j.tab[pos] = remetente === j.p1 ? 'X' : 'O';
    const res = checarVitoriaVelha(j.tab);
    if (res) {
      delete velhas[from];
      const fim = res === 'EMPATE' ? '⚖️ *DEU VELHA (EMPATE)!*' : '🏆 *VITÓRIA DE @' + remetente.split('@')[0] + '!*';
      await sock.sendMessage(from, { text: renderVelha(j.tab) + '\n\n' + fim, mentions: [remetente] }, { quoted: msg });
      return true;
    }
    j.vez = remetente === j.p1 ? j.p2 : j.p1;
    await sock.sendMessage(from, { text: renderVelha(j.tab) + '\n\n👉 Vez de @' + j.vez.split('@')[0] + ' (*' + p + 'jogar 1-9*)', mentions: [j.vez] }, { quoted: msg });
    return true;
  }

  if (comando === 'forca') {
    const item = palavrasForca[crypto.randomInt(0, palavrasForca.length)];
    forcas[from] = { palavra: item.p, dica: item.d, certas: [], erradas: [], vidas: 6 };
    const vis = item.p.split('').map(() => '_').join(' ');
    return responder('🪢 *JOGO DA FORCA INICIADO!*\n\n💡 *Dica:* ' + item.d + '\n🔤 *Palavra:* `' + vis + '` (' + item.p.length + ' letras)\n❤️ *Vidas:* 6\n\n👉 Use *' + p + 'letra A* ou *' + p + 'chutar PALAVRA*');
  }

  if (comando === 'letra' || comando === 'chutar') {
    const f = forcas[from];
    if (!f) return responder('❌ Nenhuma Forca ativa! Use *' + p + 'forca*.');
    const ent = (args[0] || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z]/g, '');
    if (!ent) return responder('❌ Digite uma letra ou palavra!');

    if (comando === 'chutar') {
      if (ent === f.palavra) { delete forcas[from]; return responder('🎉 *ACERTOU EM CHEIO!* A palavra era *' + f.palavra + '*!'); }
      f.vidas -= 1;
    } else {
      const l = ent[0];
      if (f.certas.includes(l) || f.erradas.includes(l)) return responder('⚠️ A letra *' + l + '* já foi tentada!');
      if (f.palavra.includes(l)) f.certas.push(l);
      else { f.erradas.push(l); f.vidas -= 1; }
    }

    const ganhou = f.palavra.split('').every(c => f.certas.includes(c));
    if (ganhou) { delete forcas[from]; return responder('🏆 *PARABÉNS!* Completaram a palavra: *' + f.palavra + '*!'); }
    if (f.vidas <= 0) { const pal = f.palavra; delete forcas[from]; return responder('💀 *ENFORCADO!* Fim de jogo! A palavra era: *' + pal + '*'); }

    const vis = f.palavra.split('').map(c => f.certas.includes(c) ? c : '_').join(' ');
    return responder('🪢 *FORCA*\n💡 *Dica:* ' + f.d + '\n🔤 `' + vis + '`\n❤️ *Vidas:* ' + f.vidas + ' | ❌ *Erros:* ' + (f.erradas.join(', ') || 'nenhum'));
  }
  if (comando === 'quiz' || comando === 'vf') {
    await reagir('🧠');
    const ehVf = comando === 'vf';
    const prompt = ehVf
      ? 'Crie 1 afirmação curiosa de Verdadeiro ou Falso em português. Responda EXATAMENTE no formato: PERGUNTA|V (ou F se for falsa). Sem texto extra.'
      : 'Crie 1 pergunta curta de conhecimentos gerais em português com 4 alternativas A, B, C, D. Responda EXATAMENTE no formato: PERGUNTA|A) op1 / B) op2 / C) op3 / D) op4|A (letra correta). Sem texto extra.';
    try {
      const raw = await perguntarIA(prompt);
      const partes = raw.split('|').map(s => s.trim());
      if (ehVf && partes.length >= 2) {
        const gabarito = partes[1].toUpperCase().startsWith('V') ? 'V' : 'F';
        quizzes[from] = { tipo: 'vf', resp: gabarito };
        return responder('❓ *VERDADEIRO OU FALSO (+400 🩸)*\n\n_' + partes[0] + '_\n\n👉 Responda rápido com *' + p + 'resp v* ou *' + p + 'resp f*!');
      } else if (!ehVf && partes.length >= 3) {
        const gabarito = partes[2].toUpperCase()[0];
        quizzes[from] = { tipo: 'quiz', resp: gabarito };
        return responder('🧠 *QUIZ RELÂMPAGO (+400 🩸)*\n\n*' + partes[0] + '*\n' + partes[1] + '\n\n👉 Responda rápido com *' + p + 'resp A*, *B*, *C* ou *D*!');
      }
      throw new Error();
    } catch { return responder('❌ Erro ao gerar pergunta agora. Tente novamente!'); }
  }

  if (comando === 'resp') {
    const q = quizzes[from];
    if (!q) return responder('❌ Nenhum Quiz ativo! Use *' + p + 'quiz* ou *' + p + 'vf*.');
    const r = (args[0] || '').toUpperCase()[0];
    if (!r) return responder('👉 Digite sua resposta! Ex: *' + p + 'resp A* ou *' + p + 'resp V*');
    if (r === q.resp) {
      delete quizzes[from];
      const db = fs.existsSync('./dados/usuarios.json') ? JSON.parse(fs.readFileSync('./dados/usuarios.json')) : {};
      if (db[remetente]) { db[remetente].sangue = (db[remetente].sangue || 0) + 400; fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2)); }
      await sock.sendMessage(from, { text: '🎉 *RESPOSTA CERTA!* @' + remetente.split('@')[0] + ' acertou (*' + r + '*) e ganhou *+400 🩸*!', mentions: [remetente] }, { quoted: msg });
      return true;
    }
    return responder('❌ Errou! Outra pessoa ainda pode tentar!');
  }

  if (comando === 'akinator' || comando === 'aki') {
    const arg = (consulta || '').trim().toLowerCase();
    if (!arg || arg === 'iniciar' || arg === 'novo') {
      const q1 = AKI_Q[0];
      akinators[remetente] = { cand: [...AKI_DB], feitas: new Set([q1.key]), key: q1.key, passo: 1 };
      return responder('🧞 *AKINATOR INICIADO!*\nPense em um personagem.\n\n*Pergunta 1:* ' + q1.t + '\n_Responda: *' + p + 'akinator sim*, *' + p + 'akinator nao* ou *' + p + 'akinator talvez*_');
    }
    const s = akinators[remetente];
    if (!s || !s.cand) return responder('🧞 Digite *' + p + 'akinator* para começar!');
    if (['sim', 's'].includes(arg)) s.cand = s.cand.filter(c => c[s.key] === true);
    else if (['nao', 'não', 'n'].includes(arg)) s.cand = s.cand.filter(c => c[s.key] === false);
    const rest = AKI_Q.filter(q => !s.feitas.has(q.key));
    if (s.cand.length <= 1 || rest.length === 0) {
      delete akinators[remetente];
      const chute = s.cand[0]?.nome || 'um personagem secreto que ainda não conheço!';
      return responder('🧞✨ *Você pensou em:*\n\n🏆 *' + chute.toUpperCase() + '*!\n\n_Digite *' + p + 'akinator* para jogar de novo!_');
    }
    rest.sort((a, b) => Math.abs(s.cand.filter(c => c[a.key]).length - s.cand.length / 2) - Math.abs(s.cand.filter(c => c[b.key]).length - s.cand.length / 2));
    const prox = rest[0];
    s.feitas.add(prox.key); s.key = prox.key; s.passo += 1;
    return responder('🧞 *Pergunta ' + s.passo + ':* ' + prox.t + '\n_Responda: *' + p + 'akinator sim*, *' + p + 'akinator nao* ou *' + p + 'akinator talvez*_');
  }

  return false;
}

module.exports = { comandosJogosGrupo };
