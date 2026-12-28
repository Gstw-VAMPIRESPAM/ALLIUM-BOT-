const config = require('../config');
const { fmtNum } = require('./parser_apostas');
const { TABELA_NIVEL_PET, FAMILIARES_POOL, PRECOS_CAIXA, CUSTO_SLOT_2, calcularPoderPet, sortearCaixaPet } = require('./familiares_dados');
const { comandoPetsHabilidades } = require('./pets_habilidades');
const { lerDbRapido, salvarDbRapido } = require('./cache_db');

function initPets(u) {
  if (!Array.isArray(u.petsGuardados)) u.petsGuardados = [];
  if (!Array.isArray(u.petsEquipados)) u.petsEquipados = u.pet?.id ? [u.pet] : [];
  for (const pt of [...u.petsGuardados, ...u.petsEquipados]) {
    if (!pt.nivel) pt.nivel = 1;
    if (typeof pt.ascensao !== 'number') pt.ascensao = 0;
  }
  if (typeof u.slot2Desbloqueado !== 'boolean') u.slot2Desbloqueado = false;
}

async function comandoPetForja({ sock, from, remetente, msg, comando, args, responder }) {
  if (await comandoPetsHabilidades({ sock, from, remetente, msg, comando, args, responder })) return true;
  const p = config.prefixo;
  const cmds = ['pet', 'pets', 'familiar', 'caixapet', 'equiparpet', 'evoluirpet', 'ascenderpet', 'ascender', 'desbloquearslot', 'coletarpet', 'luacheiapet', 'urubu', 'urubudopix', 'listapets', 'bestiario'];
  if (!cmds.includes(comando)) return false;

  const db = lerDbRapido();
  if (!db[remetente]) db[remetente] = { nome: msg.pushName || 'Vampiro', sangue: 150, xp: 0, nivel: 1, titulo: 'Recém-Transformado', titulosObtidos: [] };
  const user = db[remetente];
  initPets(user);

  if (['listapets', 'bestiario'].includes(comando)) {
    const linhas = FAMILIARES_POOL.map(f => `• *${f.nome}* [${f.raridade}]\n   ↳ _${f.desc}_`).join('\n');
    return responder(`📖 *BESTIÁRIO DE FAMILIARES (${FAMILIARES_POOL.length})*\n\n${linhas}`);
  }

  if (comando === 'caixapet') {
    const tipo = String(args[0] || '').toLowerCase();
    const custo = PRECOS_CAIXA[tipo];
    if (!custo) return responder(`📦 *CAIXAS DE FAMILIAR*\n⚪ *${p}caixapet comum* — *1M 🩸*\n🟣 *${p}caixapet epica* — *50M 🩸*\n🟡 *${p}caixapet lendaria* — *2.5B 🩸*\n👑 *${p}caixapet mitica* — *100B 🩸*`);
    if ((user.sangue || 0) < custo) return responder(`🩸 Saldo insuficiente (*${fmtNum(custo)} 🩸*).`);
    user.sangue -= custo;
    const sorteado = sortearCaixaPet(tipo, user.petsEquipados.length + user.petsGuardados.length);
    if (!sorteado) { salvarDbRapido(db); return responder('📦 *CAIXA VAZIA!* 💨 Tente novamente.'); }
    if ([...user.petsEquipados, ...user.petsGuardados].some(x => x.id === sorteado.id)) {
      const reemb = Math.floor(custo * 0.5); user.sangue += reemb; salvarDbRapido(db);
      return responder(`📦 *REPETIDO (${sorteado.nome})!* Convertido em *+${fmtNum(reemb)} 🩸*!`);
    }
    user.petsGuardados.push(sorteado); salvarDbRapido(db);
    return responder(`🎉 *NOVO FAMILIAR:* *${sorteado.nome}* (${sorteado.raridade})\n🔮 _${sorteado.desc}_\n👉 Equipe com *${p}equiparpet ${user.petsGuardados.length}*`);
  }

  if (comando === 'desbloquearslot') {
    if (user.slot2Desbloqueado) return responder('✅ Slot 2 já liberado!');
    if ((user.sangue || 0) < CUSTO_SLOT_2) return responder(`🔒 Custa *${fmtNum(CUSTO_SLOT_2)} 🩸*!`);
    user.sangue -= CUSTO_SLOT_2; user.slot2Desbloqueado = true; salvarDbRapido(db);
    return responder('🔓 *2º SLOT DE FAMILIAR DESBLOQUEADO!*');
  }

  if (comando === 'equiparpet') {
    const idx = parseInt(args[0], 10) - 1;
    if (isNaN(idx) || !user.petsGuardados[idx]) return responder(`❌ Número inválido! Veja *${p}pet*.`);
    const maxS = user.slot2Desbloqueado ? 2 : 1;
    const esc = user.petsGuardados.splice(idx, 1)[0];
    if (user.petsEquipados.length >= maxS) user.petsGuardados.push(user.petsEquipados.shift());
    user.petsEquipados.push(esc); salvarDbRapido(db);
    return responder(`🦇 *${esc.nome}* (Nv.${esc.nivel} | ${esc.ascensao || 0}★) equipado!`);
  }

  if (comando === 'evoluirpet') {
    const pet = user.petsEquipados[(parseInt(args[0], 10) || 1) - 1];
    if (!pet) return responder(`❌ Nenhum pet neste slot! Use *${p}evoluirpet 1* (ou *2*).`);
    if (pet.nivel >= 10) return responder(`👑 Nível 10 atingido! Use *${p}ascenderpet ${args[0] || 1}* para ascender a estrela (★)!`);
    const prox = pet.nivel + 1;
    const info = TABELA_NIVEL_PET[prox];
    if ((user.sangue || 0) < info.custo) return responder(`🩸 Custa *${fmtNum(info.custo)} 🩸* para Nv.${prox}!`);
    user.sangue -= info.custo; pet.nivel = prox; salvarDbRapido(db);
    return responder(`⬆️ *${pet.nome}* subiu para *Nv.${prox} (${pet.ascensao || 0}★)*! Poder da habilidade: *${calcularPoderPet(pet).toFixed(2)}x*!`);
  }

  if (comando === 'ascenderpet' || comando === 'ascender') {
    const sNum = parseInt(args[0], 10) || 1;
    const pet = user.petsEquipados[sNum - 1];
    if (!pet) return responder(`❌ Nenhum pet no Slot ${sNum}!`);
    if (pet.nivel < 10) return responder(`⚠️ O pet precisa estar no *Nível 10* para ascender! (Atual: Nv.${pet.nivel})`);
    if ((pet.ascensao || 0) >= 5) return responder('🌟 Ascensão máxima (*5★*) já alcançada!');
    const proxEstrela = (pet.ascensao || 0) + 1;
    const custoOuro = proxEstrela * 500000000; // 500M * estrela
    if ((user.sangue || 0) < custoOuro || (user.coroas || 0) < 1) return responder(`✨ Ascender para *${proxEstrela}★* exige *${fmtNum(custoOuro)} 🩸* + *1 Coroa Vazia 👑*!`);
    user.sangue -= custoOuro; user.coroas -= 1; pet.ascensao = proxEstrela; salvarDbRapido(db);
    return responder(`🌟✨ *ASCENSÃO CONCLUÍDA!!* *${pet.nome}* alcançou *${proxEstrela}★*!\n⚡ Multiplicador de habilidade amplificado para *${calcularPoderPet(pet).toFixed(2)}x*!`);
  }

  if (comando === 'coletarpet') {
    const agora = Date.now(), msgs = [];
    const hum = user.petsEquipados.find(x => x.id === 'humano');
    if (hum) {
      if (agora - (user.ultimoHumano || 0) >= 600000) { user.ultimoHumano = agora; const g = Math.floor(1000 * calcularPoderPet(hum)); user.sangue += g; msgs.push(`🧍 *Humano:* *+${fmtNum(g)} 🩸*!`); }
      else msgs.push(`🧍 *Humano:* aguarde *${Math.ceil((600000 - (agora - user.ultimoHumano)) / 60000)}m*.`);
    }
    const corvo = user.petsEquipados.find(x => x.id === 'corvo');
    if (corvo && agora - (user.ultimoCorvo || 0) >= 1200000) {
      user.ultimoCorvo = agora;
      if (Math.random() < 0.015 * calcularPoderPet(corvo)) { const g = Math.max(1000, Math.floor(user.sangue * 0.1)); user.sangue += g; msgs.push(`🐦‍⬛ *Corvo achou:* *+${fmtNum(g)} 🩸*!`); }
      else msgs.push('🐦‍⬛ *Corvo:* nada encontrado.');
    }
    if (!msgs.length) return responder('ℹ️ Equipe *Humano* ou *Corvo* primeiro.');
    salvarDbRapido(db); return responder(msgs.join('\n'));
  }

  let txtEq = '';
  for (let s = 0; s < 2; s++) {
    if (s === 1 && !user.slot2Desbloqueado) txtEq += `🔒 *Slot 2:* Bloqueado (*${p}desbloquearslot*)\n`;
    else if (user.petsEquipados[s]) {
      const pt = user.petsEquipados[s];
      txtEq += `✅ *Slot ${s + 1}:* *${pt.nome}* [Nv.${pt.nivel} | ${pt.ascensao || 0}★ | Poder *${calcularPoderPet(pt).toFixed(2)}x*]\n   ↳ _${pt.desc}_\n`;
    } else txtEq += `⬜ *Slot ${s + 1}:* Vazio\n`;
  }
  const txtG = user.petsGuardados.length ? user.petsGuardados.map((g, i) => `*${i + 1}.* ${g.nome} (${g.raridade} | Nv.${g.nivel} ${g.ascensao || 0}★)`).join('\n') : '_Nenhum_';
  return responder(`🦇 *FAMILIARES*\n\n${txtEq}\n📦 *GUARDADOS:*\n${txtG}\n\n👉 *${p}caixapet* | *${p}equiparpet [nº]* | *${p}evoluirpet [1/2]* | *${p}ascenderpet [1/2]*\n👉 Ativos: *${p}snatch* (🦊) | *${p}cartinha* (🐯) | *${p}coletarpet*`);
}
module.exports = { comandoPetForja };
