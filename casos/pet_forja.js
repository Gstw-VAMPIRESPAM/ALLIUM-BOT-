const fs = require('fs');
const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const { TABELA_NIVEL_PET, FAMILIARES_POOL, PRECOS_CAIXA, CUSTO_SLOT_2, sortearCaixaPet } = require('./familiares_dados');
const caminhoDb = './dados/usuarios.json';

function lerDb() { return fs.existsSync(caminhoDb) ? JSON.parse(fs.readFileSync(caminhoDb)) : {}; }
function salvarDb(db) { fs.writeFileSync(caminhoDb, JSON.stringify(db, null, 2)); }

function initPets(u) {
  if (!Array.isArray(u.petsGuardados)) u.petsGuardados = [];
  if (!Array.isArray(u.petsEquipados)) u.petsEquipados = u.pet?.id ? [u.pet] : [];
  if (typeof u.slot2Desbloqueado !== 'boolean') u.slot2Desbloqueado = false;
}

async function comandoPetForja({ sock, from, remetente, msg, comando, args, responder }) {
  const p = config.prefixo;
  const cmds = ['pet', 'pets', 'familiar', 'caixapet', 'equiparpet', 'evoluirpet', 'desbloquearslot', 'coletarpet', 'luacheiapet', 'urubu', 'urubudopix', 'listapets', 'bestiario', 'petsinfo', 'forjar'];
  if (!cmds.includes(comando)) return false;

  const db = lerDb();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const user = db[remetente];
  initPets(user);

  if (['listapets', 'bestiario', 'petsinfo'].includes(comando)) {
    const linhas = FAMILIARES_POOL.map(f => '• *' + f.nome + '* [' + f.raridade + ']\n   ↳ _' + f.desc + '_').join('\n\n');
    return responder('📖 *BESTIÁRIO DE FAMILIARES (' + FAMILIARES_POOL.length + ')*\n\n' + linhas);
  }

  if (comando === 'caixapet') {
    const tipo = String(args[0] || '').toLowerCase();
    const custo = PRECOS_CAIXA[tipo];
    if (!custo) {
      return responder(
        '📦 *CAIXAS DE FAMILIAR*\n_(Quanto mais pets você tem, maior a chance de vir vazia!)_\n\n' +
        '⚪ *' + p + 'caixapet comum* — *1.000.000 🩸*\n' +
        '🟣 *' + p + 'caixapet epica* — *50.000.000 🩸*\n' +
        '🟡 *' + p + 'caixapet lendaria* — *2.500.000.000 🩸*\n' +
        '👑 *' + p + 'caixapet mitica* — *100.000.000.000 🩸*'
      );
    }
    if ((user.sangue || 0) < custo) return responder('🩸 Saldo insuficiente (*' + fmtNum(custo) + ' 🩸*).');
    user.sangue -= custo;
    const totalPets = user.petsEquipados.length + user.petsGuardados.length;
    const sorteado = sortearCaixaPet(tipo, totalPets);

    if (!sorteado) {
      salvarDb(db);
      return responder('📦 *CAIXA ABERTA...* 💨\nVeio *VAZIA*! (Você já possui *' + totalPets + '* familiar(es), aumentando a dificuldade).');
    }
    const jaTem = [...user.petsEquipados, ...user.petsGuardados].some(x => x.id === sorteado.id);
    if (jaTem) {
      const reembolso = Math.floor(custo * 0.50);
      user.sangue += reembolso;
      salvarDb(db);
      return responder('📦 *FAMILIAR REPETIDO!* Você já possui *' + sorteado.nome + '*!\n♻️ Convertido automaticamente em *+' + fmtNum(reembolso) + ' 🩸* (50% da caixa)!');
    }
    user.petsGuardados.push(sorteado);
    salvarDb(db);
    return responder('🎉 *NOVO FAMILIAR!*\n✨ *' + sorteado.nome + '* (' + sorteado.raridade + ')\n🔮 _' + sorteado.desc + '_\n👉 Equipe com *' + p + 'equiparpet ' + user.petsGuardados.length + '*');
  }

  if (comando === 'desbloquearslot') {
    if (user.slot2Desbloqueado) return responder('✅ Slot 2 já desbloqueado!');
    if ((user.sangue || 0) < CUSTO_SLOT_2) return responder('🔒 Custa *' + fmtNum(CUSTO_SLOT_2) + ' 🩸*!');
    user.sangue -= CUSTO_SLOT_2;
    user.slot2Desbloqueado = true;
    salvarDb(db);
    return responder('🔓 *2º SLOT DESBLOQUEADO!* Agora pode equipar 2 Familiares!');
  }

  if (comando === 'equiparpet') {
    const idx = parseInt(args[0], 10) - 1;
    if (isNaN(idx) || !user.petsGuardados[idx]) return responder('❌ Número inválido! Veja em *' + p + 'pet*.');
    const maxS = user.slot2Desbloqueado ? 2 : 1;
    const esc = user.petsGuardados.splice(idx, 1)[0];
    if (user.petsEquipados.length >= maxS) user.petsGuardados.push(user.petsEquipados.shift());
    user.petsEquipados.push(esc);
    salvarDb(db);
    return responder('🦇 *' + esc.nome + '* (Nv. ' + esc.nivel + ') equipado!');
  }

  if (['evoluirpet', 'ascender', 'evoluir'].includes(comando)) {
    const sIdx = (parseInt(args[0], 10) || 1) - 1;
    const pet = user.petsEquipados[sIdx];
    if (!pet) return responder('❌ Nenhum familiar neste slot! Use *' + p + 'evoluirpet 1* (ou *2*).');
    if (pet.nivel >= 10) return responder('👑 Já está no *Nível 10 (Máximo)*!');
    const prox = pet.nivel + 1;
    const info = TABELA_NIVEL_PET[prox];
    if ((user.sangue || 0) < info.custo) return responder('🩸 Evoluir para *Nv. ' + prox + '* custa *' + fmtNum(info.custo) + ' 🩸*!');
    user.sangue -= info.custo;
    pet.nivel = prox;
    salvarDb(db);
    return responder('⬆️ *' + pet.nome + '* subiu para *Nv. ' + prox + '*!\n🩸 +' + info.caca + '% caça | 🍀 +' + info.sorte + '% sorte | 💰 +' + info.lucro + '% lucro');
  }

  if (comando === 'coletarpet') {
    const agora = Date.now();
    const msgs = [];
    if (user.petsEquipados.some(x => x.id === 'humano')) {
      const petHum = user.petsEquipados.find(x => x.id === 'humano');
      const ganhoHum = 1000 * (petHum?.nivel || 1);
      if (agora - (user.ultimoHumano || 0) >= 600000) { user.ultimoHumano = agora; user.sangue += ganhoHum; msgs.push('🧍 *Humano (Nv.' + (petHum?.nivel || 1) + '):* *+' + fmtNum(ganhoHum) + ' 🩸*!'); }
      else msgs.push('🧍 *Humano:* aguarde *' + Math.ceil((600000 - (agora - user.ultimoHumano)) / 60000) + 'm*.');
    }
    if (user.petsEquipados.some(x => x.id === 'corvo')) {
      if (agora - (user.ultimoCorvo || 0) >= 1200000) {
        user.ultimoCorvo = agora;
        const petCor = user.petsEquipados.find(x => x.id === 'corvo');
        const chCor = 0.01 + ((petCor?.nivel || 1) - 1) * 0.005;
        if (Math.random() < chCor) { const g = Math.max(1000, Math.floor(user.sangue * 0.1)); user.sangue += g; msgs.push('🐦‍⬛ *Corvo achou cadáver!* *+' + fmtNum(g) + ' 🩸*!'); }
        else msgs.push('🐦‍⬛ *Corvo:* nada encontrado (1% chance).');
      } else msgs.push('🐦‍⬛ *Corvo:* aguarde *' + Math.ceil((1200000 - (agora - user.ultimoCorvo)) / 60000) + 'm*.');
    }
    if (!msgs.length) return responder('ℹ️ Equipe *Humano de Estimação* ou *Corvo Carmesim* primeiro.');
    salvarDb(db);
    return responder(msgs.join('\n'));
  }

  if (comando === 'luacheiapet') {
    if (!user.petsEquipados.some(x => x.id === 'lobisomem')) return responder('🌕 Equipe o *Filhote de Lobisomem*!');
    if (Date.now() - (user.ultimaLuaPet || 0) < 86400000) return responder('⏳ Recarrega em *' + Math.ceil((86400000 - (Date.now() - user.ultimaLuaPet)) / 3600000) + 'h*!');
    user.ultimaLuaPet = Date.now();
    user.luaCheiaPetAte = Date.now() + 1200000;
    salvarDb(db);
    return responder('🌕🐺 *LUA CHEIA ATIVADA!* +20% sorte por 20 minutos!');
  }

  if (comando === 'urubu' || comando === 'urubudopix') {
    if (!user.petsEquipados.some(x => x.id === 'urubu')) return responder('🦅💸 Equipe o *Urubu do Pix*!');
    if (Date.now() - (user.ultimoUrubu || 0) < 300000) return responder('⏳ Aguarde *' + Math.ceil((300000 - (Date.now() - user.ultimoUrubu)) / 60000) + 'm*!');
    const quoted = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const vitimaJid = msg?.message?.extendedTextMessage?.contextInfo?.participant;
    const txtCit = quoted?.conversation || quoted?.extendedTextMessage?.text || '';
    if (!quoted || !vitimaJid || vitimaJid === remetente || !db[vitimaJid] || !/(ganhou|lucro|venceu|jackpot|retorno)/i.test(txtCit)) {
      return responder('🦅💸 Responda à mensagem de *vitória de aposta* de outro player com *' + p + 'urubudopix*!');
    }
    user.ultimoUrubu = Date.now();
    const petUru = user.petsEquipados.find(x => x.id === 'urubu');
    const chUru = 0.01 + ((petUru?.nivel || 1) - 1) * 0.005;
    if (Math.random() < chUru) {
      const mVal = txtCit.match(/\+([\d.]+)/);
      const base = mVal ? Number(mVal[1].replace(/\./g, '')) : Math.floor((db[vitimaJid].sangue || 0) * 0.1);
      const golpe = Math.min(db[vitimaJid].sangue || 0, Math.max(500, Math.floor(base * 0.5)));
      db[vitimaJid].sangue -= golpe;
      user.sangue += golpe;
      salvarDb(db);
      return sock.sendMessage(from, { text: '🦅💸 *GOLPE DO URUBU DO PIX!!* @' + remetente.split('@')[0] + ' levou *+' + fmtNum(golpe) + ' 🩸* de @' + vitimaJid.split('@')[0] + '!', mentions: [remetente, vitimaJid] }, { quoted: msg });
    }
    salvarDb(db);
    return responder('🦅💸 Pix bloqueado desta vez (1% chance)! Tente em 5 min.');
  }

  let txtEq = '';
  for (let s = 0; s < 2; s++) {
    if (s === 1 && !user.slot2Desbloqueado) txtEq += '🔒 *Slot 2:* Bloqueado (*' + p + 'desbloquearslot*)\n';
    else if (user.petsEquipados[s]) {
      const pt = user.petsEquipados[s];
      const st = TABELA_NIVEL_PET[pt.nivel] || TABELA_NIVEL_PET[1];
      const prox = pt.nivel < 10 ? fmtNum(TABELA_NIVEL_PET[pt.nivel + 1].custo) + ' 🩸' : 'MÁX';
      txtEq += '✅ *Slot ' + (s + 1) + ':* *' + pt.nome + '* (Nv.' + pt.nivel + ')\n   ↳ +' + st.caca + '% caça | +' + st.sorte + '% sorte | +' + st.lucro + '% lucro _(Evoluir: ' + prox + ')_\n';
    } else txtEq += '⬜ *Slot ' + (s + 1) + ':* Vazio\n';
  }
  const txtG = user.petsGuardados.length ? user.petsGuardados.map((g, i) => '*' + (i + 1) + '.* ' + g.nome + ' (' + g.raridade + ' | Nv.' + g.nivel + ')').join('\n') : '_Nenhum_';
  return responder('🦇 *FAMILIARES*\n\n' + txtEq + '\n📦 *GUARDADOS:*\n' + txtG + '\n\n👉 *' + p + 'caixapet* | *' + p + 'equiparpet [nº]* | *' + p + 'evoluirpet [1/2]*\n👉 *' + p + 'coletarpet* | *' + p + 'luacheiapet* | *' + p + 'urubudopix*');
}

module.exports = { comandoPetForja };
