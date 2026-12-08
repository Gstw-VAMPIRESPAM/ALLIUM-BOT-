const { execFile, exec } = require('child_process');
const yts = require('yt-search');
const fs = require('fs');
const config = require('../config');

const B = String.fromCharCode(47);
const PROTO = 'https:' + B + B;

function curlGet(url) {
  return new Promise((resolve, reject) => {
    execFile('curl', ['-4', '-sL', '--max-time', '12', '-A', 'Mozilla/5.0', url], { maxBuffer: 4 * 1024 * 1024 }, (err, out) => {
      if (err || !out) return reject(err || new Error('Vazio'));
      resolve(out);
    });
  });
}

function baixarArquivo(url, destino) {
  return new Promise((resolve) => {
    execFile('curl', ['-4', '-sL', '--max-time', '15', '-A', 'Mozilla/5.0', '-o', destino, url], () => {
      resolve(fs.existsSync(destino) && fs.statSync(destino).size > 1000);
    });
  });
}

async function comandosMemes(sock, msg, comando, texto, from, responder, reagir) {
  if (!['meme', 'efeito', 'sfx', 'sommeme'].includes(comando)) return false;

  const p = config.prefixo;
  if (!texto) {
    await reagir('❌');
    return responder('🔊 Digite o nome do meme ou efeito sonoro! Ex: *' + p + 'meme cavalo* ou *' + p + 'meme vine boom*');
  }

  await reagir('🔊');
  const id = Date.now();
  const mp3Temp = './dados/meme_' + id + '.mp3';
  const oggFinal = './dados/meme_' + id + '.ogg';

  try {
    let baixou = false;

    // 1. Busca no MyInstants (efeitos sonoros e memes curtos instantâneos)
    try {
      const urlBusca = PROTO + 'https://myinstants.com' + B + 'pt' + B + 'search' + B + '?name=' + encodeURIComponent(texto.trim());
      const html = await curlGet(urlBusca);
      const partes = html.split("play('");
      if (partes.length > 1) {
        const caminhoMp3 = partes[1].split("'")[0];
        const urlMp3 = caminhoMp3.startsWith('http') ? caminhoMp3 : PROTO + 'https://myinstants.com' + caminhoMp3;
        baixou = await baixarArquivo(urlMp3, mp3Temp);
      }
    } catch {}

    // 2. Fallback: busca efeito sonoro curto (até 25s) no YouTube via yt-dlp
    if (!baixou) {
      const busca = await yts(texto.trim() + ' efeito sonoro meme');
      const curto = (busca?.videos || []).find(v => v.seconds > 0 && v.seconds <= 25);
      if (curto) {
        await new Promise((res) => {
          execFile('yt-dlp', ['-f', 'bestaudio', '--max-filesize', '5M', '-o', mp3Temp, curto.url], { timeout: 30000 }, () => res());
        });
        baixou = fs.existsSync(mp3Temp) && fs.statSync(mp3Temp).size > 1000;
      }
    }

    if (!baixou) throw new Error('Não encontrado');

    // Converte para OGG/Opus nítido (pronto para tocar e até colar em figurinhas com *audio!)
    exec('ffmpeg -y -i ' + mp3Temp + ' -vn -c:a libopus -b:a 64k -ar 48000 ' + oggFinal, async (err) => {
      if (fs.existsSync(mp3Temp)) fs.unlinkSync(mp3Temp);
      if (err || !fs.existsSync(oggFinal)) {
        await reagir('❌');
        return responder('❌ Erro ao processar o áudio do meme.');
      }
      await sock.sendMessage(from, { audio: fs.readFileSync(oggFinal), mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: msg });
      fs.unlinkSync(oggFinal);
    });
  } catch {
    if (fs.existsSync(mp3Temp)) fs.unlinkSync(mp3Temp);
    await reagir('❌');
    await responder('❌ Não encontrei nenhum efeito sonoro ou meme para *' + texto + '*.');
  }

  return true;
}

module.exports = { comandosMemes };
