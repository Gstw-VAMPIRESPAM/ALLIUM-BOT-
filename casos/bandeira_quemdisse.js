const crypto = require('crypto');
const config = require('../config');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

const RODADAS_BQ = new Map();

const BANDEIRAS = [
  { e: '🇧🇷', r: ['brasil', 'brazil'] }, { e: '🇦🇷', r: ['argentina'] }, { e: '🇯🇵', r: ['japao', 'japan'] },
  { e: '🇩🇪', r: ['alemanha', 'germany'] }, { e: '🇫🇷', r: ['franca', 'france'] }, { e: '🇮🇹', r: ['italia', 'italy'] },
  { e: '🇪🇸', r: ['espanha', 'spain'] }, { e: '🇵🇹', r: ['portugal'] }, { e: '🇺🇸', r: ['estados unidos', 'eua', 'usa'] },
  { e: '🇬🇧', r: ['reino unido', 'inglaterra', 'uk'] }, { e: '🇨🇦', r: ['canada'] }, { e: '🇲🇽', r: ['mexico'] },
  { e: '🇰🇷', r: ['coreia do sul', 'coreia'] }, { e: '🇨🇳', r: ['china'] }, { e: '🇷🇺', r: ['russia'] },
  { e: '🇦🇺', r: ['australia'] }, { e: '🇿🇦', r: ['africa do sul'] }, { e: '🇪🇬', r: ['egito'] },
  { e: '🇨🇴', r: ['colombia'] }, { e: '🇨🇱', r: ['chile'] }, { e: '🇵🇪', r: ['peru'] }, { e: '🇺🇾', r: ['uruguai'] },
  { e: '🇨🇭', r: ['suica'] }, { e: '🇸🇪', r: ['suecia'] }, { e: '🇳🇴', r: ['noruega'] }, { e: '🇳🇱', r: ['holanda', 'paises baixos'] },
  { e: '🇧🇪', r: ['belgica'] }, { e: '🇬🇷', r: ['grecia'] }, { e: '🇹🇷', r: ['turquia'] }, { e: '🇮🇳', r: ['india'] }
];

const FRASES_PERS = [
  { f: '"Eu vou me tornar o Rei dos Piratas!"', obra: 'One Piece', r: ['luffy', 'monkey d luffy'] },
  { f: '"Tô certo! Dattebayo!"', obra: 'Naruto', r: ['naruto', 'naruto uzumaki'] },
  { f: '"Oi, eu sou o Goku!"', obra: 'Dragon Ball', r: ['goku', 'son goku'] },
  { f: '"Não importa quantos aliados você tenha ao redor, você morrerá sozinho."', obra: 'Jujutsu Kaisen', r: ['gojo', 'satoru gojo'] },
  { f: '"Levante-se." (Arise)', obra: 'Solo Leveling', r: ['jinwoo', 'sung jinwoo', 'jin woo'] },
  { f: '"Eu sou... Atômico." (I Am Atomic)', obra: 'The Eminence in Shadow', r: ['shadow', 'cid', 'cid kagenou'] },
  { f: '"Eu sou o Batman."', obra: 'DC Comics', r: ['batman', 'bruce wayne'] },
  { f: '"Com grandes poderes vêm grandes responsabilidades."', obra: 'Homem-Aranha', r: ['tio ben', 'ben parker', 'homem aranha', 'peter parker'] },
  { f: '"Eu sou inevitável."', obra: 'Vingadores: Ultimato', r: ['thanos'] },
  { f: '"Eu sou o Homem de Ferro."', obra: 'Vingadores', r: ['tony stark', 'homem de ferro'] },
  { f: '"A vingança nunca é plena, mata a alma e a envenena."', obra: 'Chaves', r: ['seu madruga', 'madruga'] },
  { f: '"Pika, Pikachu!"', obra: 'Pokémon', r: ['pikachu'] },
  { f: '"Ao infinito e além!"', obra: 'Toy Story', r: ['buzz', 'buzz lightyear'] },
  { f: '"O que é um homem? Uma miserável pilha de segredos!"', obra: 'Castlevania', r: ['dracula'] }
];

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').trim();

async function processarRespostaBandeiraQuemDisse(sock, msg, from, remetente, body) {
  const r = RODADAS_BQ.get(from);
  if (!r || !body) return false;
  const chute = norm(body);
  if (!r.respostas.includes(chute)) return false;

  RODADAS_BQ.delete(from);
  clearTimeout(r.timer);
  const db = lerDbRapido();
  if (db[remetente]) {
    var _prBq = 1000 + (Math.min(200, db[remetente].nivel || 1) * 250);
    db[remetente].sangue = (db[remetente].sangue || 0) + _prBq;
    db[remetente].vitoriasJogos = (db[remetente].vitoriasJogos || 0) + 1;
    const hj = new Date().toISOString().slice(0, 10);
    if (db[remetente].vitDiaData !== hj) { db[remetente].vitDiaData = hj; db[remetente].vitoriasDia = 0; }
    db[remetente].vitoriasDia = (db[remetente].vitoriasDia || 0) + 1;
    salvarDbRapido(db);
  }
  await sock.sendMessage(from, {
    text: '🎉 @' + remetente.split('@')[0] + ' acertou (*' + r.oficial + '*) e ganhou *+` + (typeof _prBq !== "undefined" ? _prBq : 1000).toLocaleString("pt-BR") + ` 🩸*!',
    mentions: [remetente]
  }, { quoted: msg });
  return true;
}

async function comandoBandeiraQuemDisse({ sock, from, comando, responder }) {
  if (!['bandeira', 'bandeiras', 'quemdisse', 'frase'].includes(comando)) return false;
  if (!from.endsWith('@g.us')) return responder('🎮 Use em grupos!');
  if (RODADAS_BQ.has(from)) return responder('⏳ Já existe uma rodada ativa! Responda direto no chat.');

  if (comando === 'bandeira' || comando === 'bandeiras') {
    const item = BANDEIRAS[crypto.randomInt(0, BANDEIRAS.length)];
    const oficial = item.r[0].toUpperCase();
    const timer = setTimeout(() => {
      if (RODADAS_BQ.get(from)?.oficial === oficial) {
        RODADAS_BQ.delete(from);
        sock.sendMessage(from, { text: '⌛ *TEMPO ESGOTADO!* A bandeira ' + item.e + ' era: *' + oficial + '*!' }).catch(() => {});
      }
    }, 20000);
    RODADAS_BQ.set(from, { respostas: item.r, oficial, timer });
    return responder('🏳️🌍 *ADIVINHE A BANDEIRA (20s)!*\n\n👉 *' + item.e + '*\n\n_Digite o nome do país direto no chat (valendo +1.000 🩸)!_');
  }

  const item = FRASES_PERS[crypto.randomInt(0, FRASES_PERS.length)];
  const oficial = item.r[0].toUpperCase() + ' (' + item.obra + ')';
  const timer = setTimeout(() => {
    if (RODADAS_BQ.get(from)?.oficial === oficial) {
      RODADAS_BQ.delete(from);
      sock.sendMessage(from, { text: '⌛ *TEMPO ESGOTADO!* Quem disse foi: *' + oficial + '*!' }).catch(() => {});
    }
  }, 20000);
  RODADAS_BQ.set(from, { respostas: item.r, oficial, timer });
  return responder('💬🎭 *QUEM DISSE ESSA FRASE? (20s)*\n\n_' + item.f + '_\n\n_Digite o nome do personagem direto no chat (valendo +1.000 🩸)!_');
}
module.exports = { comandoBandeiraQuemDisse, processarRespostaBandeiraQuemDisse };
