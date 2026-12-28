const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');
const { lerConfig } = require('./sistema');
const { checarConquistas } = require('./economia');
const caminhoDb = './dados/usuarios.json';

const dropsAtivos = {};

function sortearRaridade() {
  const s = crypto.randomInt(1, 1001);
  if (s <= 5)   return { nome: '👑 DIVINO',     valor: crypto.randomInt(30000, 50001) };
  if (s <= 20)  return { nome: '🌑 OCULTO',     valor: crypto.randomInt(15000, 25001) };
  if (s <= 50)  return { nome: '🐉 MÍTICO',     valor: crypto.randomInt(7000, 12001) };
  if (s <= 110) return { nome: '⚡ ULTRA RARO', valor: crypto.randomInt(4000, 6501) };
  if (s <= 220) return { nome: '🔮 MÍSTICO',    valor: crypto.randomInt(2000, 3501) };
  if (s <= 400) return { nome: '💎 VALIOSO',    valor: crypto.randomInt(1000, 1801) };
  if (s <= 650) return { nome: '🦇 SOMBRIO',    valor: crypto.randomInt(500, 951) };
  return               { nome: '🩸 COMUM',      valor: crypto.randomInt(200, 451) };
}

async function soltarDropNosGrupos(sock) {
  const cfg = lerConfig();
  if (!cfg.brincadeiras) return;

  for (const [jid, ativo] of Object.entries(cfg.brincadeiras)) {
    if (!ativo || !jid.endsWith('@g.us') || cfg.dropsOff?.[jid]) continue;
    const item = sortearRaridade();
    dropsAtivos[jid] = { raridade: item.nome, valor: item.valor, expira: Date.now() + (15 * 60 * 1000) };

    try {
      await sock.sendMessage(jid, {
        text: '🩸 *UM RASTRO DE SANGUE SURGIU NAS SOMBRAS!*\n\n' +
          '🔎 Um frasco misterioso caiu neste grupo!\n' +
          '⚡ O primeiro a digitar *' + config.prefixo + 'coletardrop* reivindica a recompensa!'
      });
    } catch {}
  }
}

async function comandosDropsECruz(sock, msg, comando, args, from, remetente, nomeUsuario, responder, reagir) {
  const p = config.prefixo;

  if (comando === 'coletardrop' || comando === 'coletar') {
    const drop = dropsAtivos[from];
    if (!drop || Date.now() > drop.expira) {
      delete dropsAtivos[from];
      await reagir('❌');
      return responder('💨 Nenhum rastro de sangue ativo por aqui no momento!');
    }

    delete dropsAtivos[from];
    const db = fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {};
    if (!db[remetente]) db[remetente] = { nome: nomeUsuario, sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', entradaGrupo: Date.now() };
    db[remetente].sangue += drop.valor;
    fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2));

    await reagir('🧄');
    return responder('🩸 *RASTRO DE SANGUE ENCONTRADO!*\n\n' +
      'Frasco *' + drop.raridade + '*: *+' + drop.valor + ' 🩸*\n' +
      '💰 Saldo atual: *' + db[remetente].sangue + ' 🩸*');
  }

  if (comando === 'cruz' || comando === 'crucifixo') {
    const ehOuro = comando === 'crucifixo';
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;
    if (!alvo || alvo === remetente) return responder('✝️ Marque alguém: *' + p + comando + ' @usuario*');

    const db = fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {};
    const user = db[remetente];
    const campo = ehOuro ? 'crucifixos' : 'cruzes';
    if (!user || (user[campo] || 0) < 1) {
      return responder('✝️ Você não tem *' + (ehOuro ? 'Crucifixo de Ouro ⚜️' : 'Cruz Consagrada ✝️') + '*! Compre no *' + p + 'mercado*.');
    }
    if (!db[alvo]) return responder('🩸 Essa pessoa ainda não tem perfil no bot.');

    user[campo] -= 1;
    user.selamentosFeitos = (user.selamentosFeitos || 0) + 1;
    const addMs = (ehOuro ? 30 : 10) * 60 * 1000;
    const base = (db[alvo].seladoAte && db[alvo].seladoAte > Date.now()) ? db[alvo].seladoAte : Date.now();
    db[alvo].seladoAte = base + addMs;

    const totalMin = Math.ceil((db[alvo].seladoAte - Date.now()) / 60000);
    const conq = checarConquistas(user);
    fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2));

    await reagir('✝️');
    await sock.sendMessage(from, {
      text: (ehOuro ? '⚜️ *CRUCIFIXO DE OURO INVOCADO!*' : '✝️ *CRUZ CONSAGRADA INVOCADA!*') + '\n\n' +
        '⚡ @' + remetente.split('@')[0] + ' selou @' + alvo.split('@')[0] + ' (+' + (ehOuro ? 30 : 10) + ' min)!\n' +
        '⏳ *Tempo acumulado de selo:* *' + totalMin + ' minuto(s)*!' + conq,
      mentions: [remetente, alvo]
    }, { quoted: msg });
    return true;
  }

  if (comando === 'curar' || comando === 'libertar') {
    const db = fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {};
    const user = db[remetente];
    if (!user || (user.aguasBentas || 0) < 1) {
      return responder('💧 Você precisa de *1 Água Benta* na bolsa! Compre no *' + p + 'mercado* (Item 8).');
    }

    if (comando === 'curar') {
      return responder('💧 A *Água Benta* não pode ser usada em si mesmo! Peça para outro membro usar *' + p + 'libertar @você*.');
      if (!user.seladoAte || Date.now() >= user.seladoAte) return responder('✨ Você não está selado por nenhuma cruz!');
      user.aguasBentas -= 1;
      user.seladoAte = 0;
      fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2));
      await reagir('💧');
      return responder('💧 *ÁGUA BENTA USADA!* Você purificou o selo e está livre novamente!');
    }

    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;
    if (!alvo || alvo === remetente || !db[alvo]) return responder('💧 Marque quem você quer libertar! Ex: *' + p + 'libertar @usuario*');
    if (!db[alvo].seladoAte || Date.now() >= db[alvo].seladoAte) return responder('✨ Essa pessoa não está selada!');

    user.aguasBentas -= 1;
    db[alvo].seladoAte = 0;
    user.libertacoesFeitas = (user.libertacoesFeitas || 0) + 1;
    const conq = checarConquistas(user);
    fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2));

    await reagir('💧');
    await sock.sendMessage(from, {
      text: '💧 *PURIFICAÇÃO!* @' + remetente.split('@')[0] + ' usou *1 Água Benta* e libertou @' + alvo.split('@')[0] + ' do selo!' + conq,
      mentions: [remetente, alvo]
    }, { quoted: msg });
    return true;
  }

  if (comando === 'daritem' || comando === 'doaritem') {
    const ctx = msg.message?.extendedTextMessage?.contextInfo;
    const alvo = ctx?.mentionedJid?.[0] || ctx?.participant;
    const partes = args.filter(a => !a.startsWith('@'));
    const nomeItem = (partes[0] || '').toLowerCase();
    const qtd = Math.max(1, parseInt(partes[1]) || 1);

    const mapaItens = {
      escudo: { campo: 'escudo', label: 'Amuleto de Alho 🛡️' },
      alho: { campo: 'escudo', label: 'Amuleto de Alho 🛡️' },
      cruz: { campo: 'cruzes', label: 'Cruz Consagrada ✝️' },
      crucifixo: { campo: 'crucifixos', label: 'Crucifixo de Ouro ⚜️' },
      aguabenta: { campo: 'aguasBentas', label: 'Água Benta 💧' },
      agua: { campo: 'aguasBentas', label: 'Água Benta 💧' },
      capa: { campo: 'capas', label: 'Capa das Sombras 🧥' }
    };

    const info = mapaItens[nomeItem];
    if (!alvo || alvo === remetente || !info) {
      return responder('🎁 Use: *' + p + 'daritem @usuario [escudo/cruz/crucifixo/aguabenta/capa] [qtd]*');
    }

    const db = fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {};
    const eu = db[remetente];
    const ele = db[alvo];
    if (!eu || !ele) return responder('🩸 Ambos precisam ter perfil no bot.');
    if ((eu[info.campo] || 0) < qtd) return responder('❌ Você não tem *' + qtd + 'x ' + info.label + '* na bolsa!');

    eu[info.campo] -= qtd;
    ele[info.campo] = (ele[info.campo] || 0) + qtd;
    fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2));

    await reagir('🎁');
    await sock.sendMessage(from, {
      text: '🎁 *TRANSFERÊNCIA DE ITEM!*\n\n@' + remetente.split('@')[0] + ' enviou *' + qtd + 'x ' + info.label + '* para @' + alvo.split('@')[0] + '!',
      mentions: [remetente, alvo]
    }, { quoted: msg });
    return true;
  }

  return false;
}

module.exports = { soltarDropNosGrupos, comandosDropsECruz };
