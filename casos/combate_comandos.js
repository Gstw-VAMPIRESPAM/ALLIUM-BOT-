const { lerDbRapido: _lerCache, salvarDbRapido: _salvarCache } = require("./cache_db");
const { enviarFigDoGolpe } = require('./golpes_visuais');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const { ANIMES_CATALOGO, CATALOGO_HABS, syncStatusCombate, barraVisual, lerDb, salvarDb } = require('./habilidades_anime');

const CAT_PEND = new Map();

function renderAnimeCatalogo(bloco, user, p) {
  let txt = '🎌 *' + bloco.titulo + '*\n\n';
  for (const [cod, h] of Object.entries(bloco.habs)) {
    const jaTem = Array.isArray(user?.habilidades) && user.habilidades.includes(cod) ? ' ✅' : '';
    const stat = h.tipo === 'cura' ? '💚 Cura: *+' + h.cura + ' HP*' : '💥 Dano: *' + h.dano + ' HP*';
    txt += '*' + cod + '.* *' + h.nome + '*' + jaTem + '\n   ' + stat + ' | ⚡ Mana: *' + h.mana + '* | 💰 *' + fmtNum(h.custo) + ' 🩸*\n   ↳ _' + h.desc + '_\n\n';
  }
  txt += '👉 Comprar: *' + p + 'comprarhab [CÓDIGO]* (ex: *' + p + 'comprarhab ' + Object.keys(bloco.habs)[0] + '*)\n';
  txt += '👉 Atacar: *' + p + 'atacar [CÓDIGO] @usuario*';
  return txt;
}

async function comandoCombateAnime({ sock, from, remetente, msg, comando, args, responder, alvoDireto = null }) {
  const p = config.prefixo;
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const chaveCat = from + '_' + remetente;

  // Intercepta escolha numérica (1..6) após digitar *habilidades
  if (CAT_PEND.has(chaveCat)) {
    const esc = rawTxt.replace(/^[^0-9]+/, '').trim();
    if (ANIMES_CATALOGO[esc]) {
      CAT_PEND.delete(chaveCat);
      const db = lerDb();
      const user = db[remetente] || { habilidades: [] };
      return responder(renderAnimeCatalogo(ANIMES_CATALOGO[esc], user, p));
    }
  }

  const cmds = ['habilidades', 'habs', 'comprarhab', 'atacar', 'usarhab', 'vida', 'hp', 'meustatus', 'senzu', 'curar'];
  if (!cmds.includes(comando)) return false;

  const db = lerDb();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const user = db[remetente];
  syncStatusCombate(user);

  if (['vida', 'hp', 'meustatus'].includes(comando)) {
    salvarDb(db);
    const nocTxt = user.nocauteAte > Date.now()
      ? '\n💀 *STATUS:* *NOCAUTEADO* (volta em ' + Math.ceil((user.nocauteAte - Date.now()) / 60000) + ' min ou use *' + p + 'senzu*)'
      : '\n🟢 *STATUS:* Pronto para batalha';
    const minhasHabs = user.habilidades.length
      ? user.habilidades.map(cod => '*' + cod + '.* ' + (CATALOGO_HABS[cod]?.nome || cod)).join('\n')
      : '_Nenhuma (abra o catálogo em ' + p + 'habilidades)_';

    return responder(
      '⚔️ *STATUS DE COMBATE*\n\n' +
      '❤️ *HP:* ' + user.hp + ' / 1.000\n' + barraVisual(user.hp, 1000, '🟥', '⬛') + '\n' +
      '⚡ *Mana:* ' + user.mana + ' / 100\n' + barraVisual(user.mana, 100, '🟦', '⬛') +
      nocTxt + '\n\n' +
      '🔥 *SUAS TÉCNICAS:*\n' + minhasHabs + '\n\n' +
      '👉 Use *' + p + 'atacar [CÓDIGO] @usuario* ou *' + p + 'senzu*'
    );
  }

  if (comando === 'senzu' || comando === 'curar') {
    if ((user.sangue || 0) < 100000) return responder('🫘 A *Semente dos Deuses (Senzu)* custa *100.000 🩸*!');
    user.sangue -= 100000;
    user.hp = 1000;
    user.mana = 100;
    user.nocauteAte = 0;
    salvarDb(db);
    return responder('🫘✨ *SEMENTE DOS DEUSES CONSUMIDA!*\n❤️ *HP:* 1.000/1.000 | ⚡ *Mana:* 100/100 | Nocaute removido!');
  }

  if (user.nocauteAte > Date.now()) {
    const mins = Math.ceil((user.nocauteAte - Date.now()) / 60000);
    return responder('💀 *VOCÊ ESTÁ NOCAUTEADO (0 HP)!*\nAguarde *' + mins + ' minuto(s)* ou use *' + p + 'senzu* (100.000 🩸)!');
  }

  if (comando === 'habilidades' || comando === 'habs') {
    const filtro = args.join(' ').toLowerCase().replace(/\s+/g, '');
    if (filtro) {
      const bloco = Object.values(ANIMES_CATALOGO).find(b => b.alias.includes(filtro));
      if (bloco) return responder(renderAnimeCatalogo(bloco, user, p));
    }
    CAT_PEND.set(chaveCat, Date.now());
    return responder(
      '🎌 *CATÁLOGO DE HABILIDADES (18 ANIMES)*\n' +
      '_Escolha o número (1 a 18) ou digite o nome:_\n\n' +
      '*1.* 🍥 Naruto _(N1–N16)_\n' +
      '*2.* 🐉 Dragon Ball _(D1–D16)_\n' +
      '*3.* ⛩️ Jujutsu Kaisen _(J1–J18)_\n' +
      '*4.* 🔥 Kimetsu no Yaiba _(K1–K16)_\n' +
      '*5.* 🏴‍☠️ One Piece _(O1–O16)_\n' +
      '*6.* 🌙 Bleach _(B1–B14)_\n' +
      '*7.* 🌑 Shadow Eminence _(E1–E12)_\n' +
      '*8.* ♈ Cavaleiros do Zodíaco _(Z1–Z14)_\n' +
      '*9.* 👊 Hunter x Hunter _(H1–H14)_\n' +
      '*10.* ⭐ JoJo Bizarre _(G1–G14)_\n' +
      '*11.* 🪚 Chainsaw Man _(C1–C12)_\n' +
      '*12.* 🌌 Solo Leveling / Hellsing _(S1–S12)_\n' +
      '*13.* 💀 Overlord _(V1–V6)_\n' +
      '*14.* 🍀 Black Clover _(L1–L6)_\n' +
      '*15.* ⚔️ Fate / Stay Night _(F1–F6)_\n' +
      '*16.* 🔮 Mob Psycho 100 _(M1–M5)_\n' +
      '*17.* 🕷️ Tokyo Ghoul _(T1–T5)_\n' +
      '*18.* ⚔️ Attack on Titan _(A1–A5)_\n\n' +
      '👉 _Responda *1* a *18* ou *' + p + 'habilidades black clover*_'    );
  }

  if (comando === 'comprarhab') {
    const cod = String(args[0] || '').toUpperCase().trim();
    const hab = CATALOGO_HABS[cod];
    if (!hab) return responder('❌ Código inválido! Abra *' + p + 'habilidades* e use o código (ex: *N1*, *J6*, *K3*).');
    if (user.habilidades.includes(cod)) return responder('✅ Você já domina *' + hab.nome + '*!');
    if ((user.sangue || 0) < hab.custo) return responder('🩸 Saldo insuficiente (*' + fmtNum(hab.custo) + ' 🩸*).');
    user.sangue -= hab.custo;
    user.habilidades.push(cod);
    salvarDb(db);
    return responder('🎉 *TÉCNICA APRENDIDA!*\n🔥 *[' + cod + '] ' + hab.nome + '*!\n👉 Use *' + p + 'atacar ' + cod + ' @usuario*!');
  }

  if (comando === 'atacar' || comando === 'usarhab') {
    const cod = String(args[0] || '').toUpperCase().trim();
    const hab = CATALOGO_HABS[cod];
    if (!hab || !user.habilidades.includes(cod)) {
      return responder('❌ Você não possui essa técnica! Veja seus códigos em *' + p + 'vida* ou compre em *' + p + 'habilidades*.');
    }
    if (user.mana < hab.mana) {
      return responder('⚡ *Mana insuficiente!* Precisa de *' + hab.mana + ' Mana* (Você tem *' + user.mana + '/100*).');
    }

    if (hab.tipo === 'cura') {
      user.mana -= hab.mana;
      user.hp = Math.min(1000, user.hp + hab.cura);
      salvarDb(db);
      return responder('✨ *' + hab.nome + '* ativada!\n❤️ *HP:* *' + user.hp + ' / 1.000* | ⚡ *Mana:* ' + user.mana + '/100');
    }

    const alvoJid = alvoDireto || msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || msg?.message?.extendedTextMessage?.contextInfo?.participant;
    if (!alvoJid || alvoJid === remetente) return responder('🎯 Marque um alvo! Ex: *' + p + 'atacar ' + cod + ' @usuario*');
    if (!db[alvoJid]) db[alvoJid] = { nome: 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
    const alvo = db[alvoJid];
    syncStatusCombate(alvo);

    if (alvo.nocauteAte > Date.now()) return responder('💀 @' + alvoJid.split('@')[0] + ' já está nocauteado!');

    user.mana -= hab.mana;
    alvo.hp = Math.max(0, alvo.hp - hab.dano);

    let extraTxt = '';
    if (hab.efeito === 'stun') {
      alvo.atordoadoAte = Date.now() + 3 * 60000;
      extraTxt = '\n⛩️ *Efeito de Domínio:* @' + alvoJid.split('@')[0] + ' ficou paralisado por *3 minutos*!';
    }
    if (alvo.hp === 0) {
      alvo.nocauteAte = Date.now() + 10 * 60000;
      extraTxt += '\n💀 *NOCAUTE FATAL (0 HP)!!* @' + alvoJid.split('@')[0] + ' ficou inconsciente por *10 minutos*!';
      if ((alvo.bounty || 0) > 0) {
        user.sangue = (user.sangue || 0) + alvo.bounty;
        extraTxt += '\n☠️💰 *CAÇADOR DE RECOMPENSAS!* Você resgatou *+' + fmtNum(alvo.bounty) + ' 🩸* pela cabeça do alvo!';
        alvo.bounty = 0;
      }
    }

    salvarDb(db);
    await enviarFigDoGolpe(sock, from, cod, msg);
    return sock.sendMessage(from, {
      text:
        '💥 *ATAQUE EXECUTADO!*\n\n' +
        '⚔️ @' + remetente.split('@')[0] + ' usou *' + hab.nome + '* em @' + alvoJid.split('@')[0] + '!\n' +
        '🩸 *Dano:* *-' + hab.dano + ' HP* | ⚡ *Sua Mana:* ' + user.mana + '/100\n' +
        '❤️ *HP de @' + alvoJid.split('@')[0] + ':* *' + alvo.hp + ' / 1.000*\n' +
        barraVisual(alvo.hp, 1000, '🟥', '⬛') +
        extraTxt,
      mentions: [remetente, alvoJid]
    }, { quoted: msg });
  }

  return false;
}

module.exports = { comandoCombateAnime };
