const { respostaInterativaPro } = require('./interativo_pro');
const { execFile, exec } = require('child_process');
const fs = require('fs');
const crypto = require('crypto');
const webp = require('node-webpmux');
const config = require('../config');
const { perguntarIA } = require('./chaves_ia');
const { lerConfig } = require('./sistema');

const duosAtivos = {};

async function adicionarExif(bufWebp, pack, author) {
  const img = new webp.Image();
  await img.load(bufWebp);
  const json = {
    'sticker-pack-id': crypto.randomBytes(8).toString('hex'),
    'sticker-pack-name': pack,
    'sticker-pack-publisher': author,
    'emojis': ['🦇']
  };
  const exifAttr = Buffer.from([0x49,0x49,0x2A,0x00,0x08,0x00,0x00,0x00,0x01,0x00,0x41,0x57,0x07,0x00,0x00,0x00,0x00,0x00,0x16,0x00,0x00,0x00]);
  const jsonBuff = Buffer.from(JSON.stringify(json), 'utf-8');
  const exif = Buffer.concat([exifAttr, jsonBuff]);
  exif.writeUIntLE(jsonBuff.length, 14, 4);
  img.exif = exif;
  return await img.save(null);
}

async function buscarUrlsImagens(termo) {
  const urls = [];
  try {
    const u1 = 'https://wikimedia.org' + encodeURIComponent(termo + ' filetype:bitmap') + '&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url&format=json';
    const d1 = await (await fetch(u1, { headers: { 'User-Agent': 'AlliumBot/2.0' } })).json();
    for (const p of Object.values(d1?.query?.pages || {})) {
      const link = p.imageinfo?.[0]?.url;
      if (link && !link.endsWith('.svg')) urls.push(link);
    }
  } catch {}

  if (urls.length < 3) {
    try {
      const u2 = 'https://bing.com' + encodeURIComponent(termo + ' meme') + '&first=0&count=8';
      const html = await (await fetch(u2, { headers: { 'User-Agent': 'Mozilla/5.0' } })).text();
      const matches = html.match(/murl&quot;:&quot;(https?:\/\/[^&]+)&quot;/g) || [];
      for (const m of matches) {
        const clean = m.replace('murl&quot;:&quot;', '').replace('&quot;', '');
        if (!clean.endsWith('.svg')) urls.push(clean);
      }
    } catch {}
  }
  return [...new Set(urls)].slice(0, 4);
}

async function comandosBlocoC(sock, msg, comando, args, texto, from, remetente, responder, reagir) {
  const p = config.prefixo;

  // 1. *wikifig / *packfig [tema] — Busca e envia pack de figurinhas do nicho
  if (['wikifig', 'packfig', 'buscarfig', 'figpack'].includes(comando)) {
    if (!texto) return responder('🎭 Digite o tema das figurinhas! Ex: *' + p + 'wikifig bebê virando cinza*');
    await reagir('🎭');
    const links = await buscarUrlsImagens(texto.trim());
    if (!links.length) return responder('❌ Não encontrei figurinhas para *' + texto + '*.');

    let enviadas = 0;
    for (const url of links) {
      const id = Date.now() + '_' + enviadas;
      const inF = './dados/wf_in_' + id;
      const outF = './dados/wf_out_' + id + '.webp';
      try {
        const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (!res.ok) continue;
        fs.writeFileSync(inF, Buffer.from(await res.arrayBuffer()));
        await new Promise((resolve, reject) => {
          exec('ffmpeg -y -i ' + inF + ' -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000" -vcodec libwebp -lossless 0 -q:v 75 -an -vsync 0 ' + outF, (e) => e ? reject(e) : resolve());
        });
        const finalBuf = await adicionarExif(fs.readFileSync(outF), texto.slice(0, 25), config.nomeBot);
        await sock.sendMessage(from, { sticker: finalBuf });
        enviadas++;
      } catch {} finally {
        if (fs.existsSync(inF)) fs.unlinkSync(inF);
        if (fs.existsSync(outF)) fs.unlinkSync(outF);
      }
    }
    if (!enviadas) return responder('❌ Não consegui converter as figurinhas desse tema.');
    return true;
  }

  // 2. *story [@usuario] — Baixa story público do Instagram
  if (comando === 'story' || comando === 'stories' || comando === 'igstory') {
    const user = (args[0] || '').replace(/^@/, '').trim();
    if (!user) return responder('📸 Digite o @ do Instagram! Ex: *' + p + 'story neymarjr*');
    await reagir('⏳');
    const id = Date.now();
    const outTpl = './dados/story_' + id + '_%(autonumber)s.%(ext)s';
    const urlStory = 'https://instagram.com' + encodeURIComponent(user) + '/';

    execFile('yt-dlp', ['--max-downloads', '3', '--max-filesize', '25M', '-o', outTpl, urlStory], { timeout: 60000 }, async () => {
      const arqs = fs.readdirSync('./dados').filter(f => f.startsWith('story_' + id + '_'));
      if (!arqs.length) {
        await reagir('❌');
        return responder('❌ Nenhum story público encontrado para *@' + user + '* (ou o perfil é privado).');
      }
      for (const f of arqs) {
        const full = './dados/' + f;
        try {
          if (f.endsWith('.mp4')) await sock.sendMessage(from, { video: fs.readFileSync(full), caption: '📸 *Story de @' + user + '*' }, { quoted: msg });
          else await sock.sendMessage(from, { image: fs.readFileSync(full), caption: '📸 *Story de @' + user + '*' }, { quoted: msg });
        } catch {}
        fs.unlinkSync(full);
      }
      await reagir('✅');
    });
    return true;
  }
  // 3. *duolingo [idioma] + *duo [resposta] — Mini-jogo de idiomas (+30 🩸)
  if (comando === 'duolingo') {
    const idiomas = { en: 'Inglês', es: 'Espanhol', fr: 'Francês', jp: 'Japonês (romaji)' };
    const cod = (args[0] || 'en').toLowerCase();
    const nomeIdioma = idiomas[cod] || 'Inglês';
    await reagir('🦉');
    try {
      const prompt = 'Crie 1 frase curta e natural em ' + nomeIdioma + ' para um aluno traduzir para o português. Responda EXATAMENTE no formato: FRASE_ESTRANGEIRA|TRADUCAO_PORTUGUES. Sem texto extra.';
      const raw = await perguntarIA(prompt);
      const [frase, trad] = raw.split('|').map(s => s.trim());
      if (!frase || !trad) throw new Error();
      duosAtivos[from] = { trad: trad.toLowerCase(), idioma: nomeIdioma };
      return responder('🦉 *DUOLINGO DO ALLIUM (' + nomeIdioma + ')*\n\n🗣️ *Traduza para o português:*\n"' + frase + '"\n\n👉 Responda rápido com *' + p + 'duo sua tradução* (+30 🩸)!');
    } catch {
      return responder('❌ A coruja do Duolingo cochilou, tente novamente!');
    }
  }

  if (comando === 'duo') {
    const desafio = duosAtivos[from];
    if (!desafio) return responder('🦉 Nenhum desafio ativo! Comece com *' + p + 'duolingo en* (ou *es*, *fr*, *jp*).');
    if (!texto) return responder('👉 Escreva a tradução! Ex: *' + p + 'duo Eu gosto de café*');

    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, '').trim();
    const respUsr = norm(texto);
    const gabarito = norm(desafio.trad);

    if (respUsr === gabarito || gabarito.includes(respUsr) && respUsr.length >= Math.floor(gabarito.length * 0.6)) {
      delete duosAtivos[from];
      const db = fs.existsSync('./dados/usuarios.json') ? JSON.parse(fs.readFileSync('./dados/usuarios.json')) : {};
      if (db[remetente]) { db[remetente].sangue = (db[remetente].sangue || 0) + 30; fs.writeFileSync('./dados/usuarios.json', JSON.stringify(db, null, 2)); }
      await sock.sendMessage(from, { text: '🦉 *PERFEITO!* @' + remetente.split('@')[0] + ' acertou ("_' + desafio.trad + '_") e ganhou *+30 🩸*!', mentions: [remetente] }, { quoted: msg });
      return true;
    }
    return responder('❌ Ainda não! Dica: começa com *"' + desafio.trad.slice(0, 3) + '..."*');
  }

  return false;
}

// 4. Modo Interativo Humanizado com suas 4 chaves Gemini
async function respostaInterativaIA(sock, msg, from, body) {
  return await respostaInterativaPro(sock, msg, from, body);
  const cfg = lerConfig();
  if (!cfg.interativo?.[from]) return false;

  const ctx = msg.message?.extendedTextMessage?.contextInfo;
  const botNum = (sock.user?.id || '').split(':')[0].split('@')[0];
  const botLid = (sock.user?.lid || '').split(':')[0].split('@')[0];
  const part = (ctx?.participant || '').split(':')[0].split('@')[0];
  const mencoes = ctx?.mentionedJid || [];

  const respondeuBot = Boolean(part && (part === botNum || part === botLid));
  const mencionouBot = mencoes.some(j => j.includes(botNum) || (botLid && j.includes(botLid)));
  const chamouNome = body.toLowerCase().includes(config.nomeBot.toLowerCase());

  if (!respondeuBot && !mencionouBot && !chamouNome) return false;

  try {
    const prompt = 'Você é o ' + config.nomeBot + ', um participante gente boa, engraçado e bem-humorado de um grupo de WhatsApp brasileiro. Responda de forma natural, informal e curta (1 a 2 frases, como alguém conversando no zap, sem parecer robô e sem falar de vampiros): ' + body;
    const resp = await perguntarIA(prompt);
    await sock.sendMessage(from, { text: resp }, { quoted: msg });

    if (crypto.randomInt(1, 101) <= 30) {
      const links = await buscarUrlsImagens(body.split(' ').slice(0, 2).join(' ') + ' meme');
      if (links[0]) {
        const id = Date.now(), inF = './dados/int_in_' + id, outF = './dados/int_out_' + id + '.webp';
        const r = await fetch(links[0]);
        if (r.ok) {
          fs.writeFileSync(inF, Buffer.from(await r.arrayBuffer()));
          exec('ffmpeg -y -i ' + inF + ' -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000" -vcodec libwebp -q:v 70 -an ' + outF, async (e) => {
            if (fs.existsSync(inF)) fs.unlinkSync(inF);
            if (!e && fs.existsSync(outF)) {
              const st = await adicionarExif(fs.readFileSync(outF), config.nomeBot, 'Chat');
              await sock.sendMessage(from, { sticker: st });
              fs.unlinkSync(outF);
            }
          });
        }
      }
    }
    return true;
  } catch { return false; }
}

module.exports = { comandosBlocoC, respostaInterativaIA };
