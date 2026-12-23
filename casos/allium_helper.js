const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const config = require('../config');
const { getTemasMenu2 } = require('./menu_temas');

let _idxAlliumKey = 0;

function respostaLocalInteligente(q, p) {
  const t = q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  if (/tik|tok|tt|insta|ig|youtube|yt|baixar|download|musica|play|spotify|ytbusca/.test(t)) {
    return (
      `📥 *MÚSICAS & DOWNLOADS:*\n\n` +
      `• *YouTube Música/Vídeo:* *${p}play [nome]* (responda *${p}1* para MP3 c/ capa e artista ID3 ou *${p}2* para MP4) | *${p}ytbusca [termo]*.\n` +
      `• *Spotify:* *${p}spotify [nome da música ou link]*.\n` +
      `• *TikTok / Instagram:* *${p}tt [link]* | *${p}ig [link]* | *${p}yt [link]*.`
    );
  }
  if (/pet|familiar|caixapet|urubu|lobo|slot/.test(t)) {
    return (
      `🐾 *20 FAMILIARES EVOLUTIVOS:*\n\n` +
      `• *${p}listapets* | *${p}caixapet [comum|epica|lendaria|mitica]*\n` +
      `• *${p}pet* | *${p}equiparpet [nº]* | *${p}evoluirpet [1/2]* | *${p}desbloquearslot*\n` +
      `• *Habilidades:* *${p}coletarpet*, *${p}luacheiapet* e *${p}urubudopix*.`
    );
  }
  if (/habilidade|anime|atacar|mana|vida|hp|senzu|boss|torneio|pvp|procurados|recompensa/.test(t)) {
    return (
      `⚔️ *COMBATE, BOSS & 225+ HABILIDADES DE ANIME:*\n\n` +
      `• *Status & Técnicas:* *${p}vida* (1.000 HP / 100 Mana) | *${p}senzu* | *${p}habilidades* (1 a 18) | *${p}comprarhab [CÓD]* | *${p}atacar [CÓD] @u*.\n` +
      `• *Boss Mundial:* *${p}boss* | *${p}atacarboss [CÓD]*.\n` +
      `• *Arena & Torneio:* *${p}duelopvp @u [val]* (*${p}golpe [CÓD]*) | *${p}torneio [val]* (*${p}entrartorneio*) | *${p}recompensa @u [val]* (*${p}procurados*).`
    );
  }
  if (/cruz|crucifixo|terco|espelho|tomo|amaldicoar|purificar|reliquia|mercadonegro/.test(t)) {
    return (
      `🛡️ *ARTEFATOS SAGRADOS & DEFESAS:*\n\n` +
      `• *Selos (acumulam tempo):* *${p}cruz @u* (10 min), *${p}crucifixo @u* (30 min) e *${p}terco @u* (1 hora).\n` +
      `• *Defesa & Cooldowns:* *${p}espelho comprar* (reflete Cruz/Crucifixo/Terço de volta!) | *${p}tomo* (zera todos os cooldowns) | *${p}libertar @u*.\n` +
      `• *Clandestino:* *${p}mercadonegro* (*${p}comprarsombrio [1-4]*).`
    );
  }
  if (/cla|territorio|dominar|sabotar|guerra|aliar/.test(t)) {
    return (
      `🏰 *CLÃS, TERRITÓRIOS & GUERRAS:*\n\n` +
      `• *Gestão:* *${p}cla* | *${p}cla criar* | *${p}cla doar* | *${p}cla evoluir* | *${p}cla buff* | *${p}cla salario* | *${p}cla missao* | *${p}cla sublider* | *${p}cla aviso*.\n` +
      `• *Territórios & Rivalidade:* *${p}territorios* | *${p}dominar [1-4]* | *${p}coletarterritorio* | *${p}guerra @lider* | *${p}sabotar @lider*.`
    );
  }
  if (/apostar|rr|slots|21|minas|loteria|bolao|casada|duelomoedas|cassino/.test(t)) {
    return (
      `🎰 *CASSINO, LOTERIA & BOLÃO:*\n\n` +
      `• *Solo:* *${p}apostar [val/%]* (2x vitória | 7x jackpot), *${p}rr [val] [1-5]*, *${p}slots*, *${p}loteria [1-50] [val]* (25x), *${p}21* e *${p}minas*.\n` +
      `• *Coletivo & PvP:* *${p}bolao [evento]* (*${p}votarbolao [sim/nao] [val]*), *${p}casada @u [val]* e *${p}duelomoedas @u [val]*.`
    );
  }
  if (/cofre|roleta|taro|passe|profissao|pescar|vaquinha|emprestar|conquistas/.test(t)) {
    return (
      `🩸 *ECONOMIA, COFRE & PROFISSÕES:*\n\n` +
      `• *Cofre & Extrato:* *${p}cofre* (*${p}guardar*/*${p}sacarcofre* — protege contra roubo) | *${p}extrato* | *${p}card*.\n` +
      `• *Atividades:* *${p}profissao* (*${p}escolherprof [1-4]* / *${p}trabalharprof*), *${p}pescar*, *${p}roleta* (6h), *${p}taro* (2h), *${p}passe* (*${p}resgatarpasse*) e *${p}conquistas*.`
    );
  }
  if (/termo|dueto|quarteto|quiz|detetive|anagrama|casar|sorteio|enquete|toimg|vinil|clima/.test(t)) {
    return (
      `🎮 *JOGOS & UTILITÁRIOS:*\n\n` +
      `• *Jogos:* *${p}termo* | *${p}dueto* | *${p}quarteto* (*${p}termoajuda*), *${p}quiz* (20s), *${p}detetive* (*${p}acusar [1-4]*), *${p}anagrama* (*${p}palavra*), *${p}casar @u* e *${p}sorteio [val] [seg]*.\n` +
      `• *Mídia & Util:* *${p}toimg* (figurinha->foto), *${p}enquete Pergunta | Op1 | Op2*, *${p}vinil*, *${p}capa*, *${p}clima5 [cidade]*, *${p}previsao* e *${p}livro*.`
    );
  }
  return null;
}

async function comandoAlliumHelper({ msg, comando, responder, reagir }) {
  if (!['allium', 'alliumbot', 'suporte'].includes(comando)) return false;

  const p = config.prefixo || '*';
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const pergunta = rawTxt.replace(/^\S+\s*/, '').trim();

  if (!pergunta) {
    return responder(`🦇 *ASSISTENTE ALLIUM*\nPergunte qualquer dúvida sobre os comandos do bot!\nEx: *${p}allium como funciona o espelho de obsidiana e o terço?*`);
  }

  await reagir('🦇');
  const local = respostaLocalInteligente(pergunta, p);

  const keys = (process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || process.env.API_KEY || '')
    .split(',').map(k => k.trim()).filter(Boolean);

  if (keys.length) {
    const temasTxt = Object.values(getTemasMenu2(p)).map(t => `${t.titulo}\n${t.itens}`).join('\n\n');
    const prompt = `Você é o Allium, assistente oficial deste bot de WhatsApp (prefixo "${p}"). Explique de forma clara, direta e completa em português usando a lista atualizada de comandos:\n\n${temasTxt}\n\nPergunta do usuário: ${pergunta}`;
    const proto = 'https:' + '//';
    const key = keys[_idxAlliumKey++ % keys.length];
    const url = proto + 'generativelanguage.googleapis.' + 'com/v1beta/models/gemini-2.5-flash:generateContent?key=' + key;
    const payload = JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] });

    const respIa = await new Promise(resolve => {
      execFile('curl', ['-4', '-s', '-k', '--max-time', '12', '-H', 'Content-Type: application/json', '-X', 'POST', '-d', payload, url], { timeout: 14000 }, (err, stdout) => {
        if (err) return resolve(null);
        try {
          const j = JSON.parse(String(stdout || '{}'));
          resolve(j?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null);
        } catch { resolve(null); }
      });
    });

    if (respIa) return responder('🦇 *ALLIUM RESPONDE:*\n\n' + respIa);
  }

  if (local) return responder(local);
  return responder(`🦇 *ALLIUM:* Posso explicar sobre *downloads/spotify/play*, *pets*, *habilidades de anime/boss/torneio*, *terço/espelho/tomo*, *clãs/territórios*, *cassino/bolão*, *cofre/profissões*, *termo/detetive/enquete* — pergunte o que quiser ou digite *${p}menu2*!`);
}

module.exports = { comandoAlliumHelper };
