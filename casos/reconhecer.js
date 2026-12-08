const { perguntarIA } = require('./chaves_ia');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { exec } = require('child_process');
const fs = require('fs');
const yts = require('yt-search');
const config = require('../config');

const UFS = {
  '11': 'Rondônia (Norte)', '12': 'Acre (Norte)', '13': 'Amazonas (Norte)', '14': 'Roraima (Norte)',
  '15': 'Pará (Norte)', '16': 'Amapá (Norte)', '17': 'Tocantins (Norte)', '21': 'Maranhão (Nordeste)',
  '22': 'Piauí (Nordeste)', '23': 'Ceará (Nordeste)', '24': 'Rio Grande do Norte (Nordeste)',
  '25': 'Paraíba (Nordeste)', '26': 'Pernambuco (Nordeste)', '27': 'Alagoas (Nordeste)',
  '28': 'Sergipe (Nordeste)', '29': 'Bahia (Nordeste)', '31': 'Minas Gerais (Sudeste)',
  '32': 'Espírito Santo (Sudeste)', '33': 'Rio de Janeiro (Sudeste)', '35': 'São Paulo (Sudeste)',
  '41': 'Paraná (Sul)', '42': 'Santa Catarina (Sul)', '43': 'Rio Grande do Sul (Sul)',
  '50': 'Mato Grosso do Sul (Centro-Oeste)', '51': 'Mato Grosso (Centro-Oeste)',
  '52': 'Goiás (Centro-Oeste)', '53': 'Distrito Federal (Centro-Oeste)'
};

async function transcreverAudioGemini(caminhoWav) {
  try {
    const b64 = fs.readFileSync(caminhoWav).toString('base64');
    return await perguntarIA('Transcreva fielmente tudo o que é falado ou cantado neste áudio em português (ou no idioma original). Retorne apenas a transcrição limpa.', { mime_type: 'audio/wav', data: b64 });
  } catch { return null; }
}

async function comandosReconhecer(sock, msg, comando, texto, from, responder, reagir) {
  const p = config.prefixo;

  if (comando === 'nome' || comando === 'nomes' || comando === 'ibge') {
    const alvo = (texto || '').trim().split(/\s+/)[0];
    if (!alvo || alvo.length < 2) return responder('📊 Digite um nome! Ex: *' + p + 'nome Juan*');

    await reagir('📊');
    try {
      const nomeEnc = encodeURIComponent(alvo.toLowerCase());
      const [resNac, resEst] = await Promise.all([
        fetch('https://ibge.gov.br' + nomeEnc),
        fetch('https://ibge.gov.br' + nomeEnc + '?groupBy=UF')
      ]);
      const nac = await resNac.json();
      const est = await resEst.json();

      if (!nac || !nac[0] || !nac[0].res) return responder('❌ Não encontrei dados do IBGE para o nome *' + alvo + '*.');

      const totalPais = nac[0].res.reduce((acc, item) => acc + (item.frequencia || 0), 0);
      const topUfs = (est || [])
        .map(x => ({ uf: UFS[String(x.localidade)] || ('UF ' + x.localidade), qtd: x.res?.[0]?.frequencia || 0 }))
        .sort((a, b) => b.qtd - a.qtd)
        .slice(0, 5);

      let msgTxt = '📊 *CENSO IBGE — NOME "' + alvo.toUpperCase() + '"*\n\n' +
        '🇧🇷 *Total no Brasil:* *' + totalPais.toLocaleString('pt-BR') + ' pessoas*\n\n' +
        '🗺️ *Top 5 Estados / Regiões:*\n';

      topUfs.forEach((u, i) => {
        msgTxt += (i + 1) + '. *' + u.uf + '* — ' + u.qtd.toLocaleString('pt-BR') + '\n';
      });

      return responder(msgTxt.trim());
    } catch {
      return responder('❌ Erro ao consultar o IBGE agora. Tente novamente!');
    }
  }
  if (['transcrever', 'stt', 'shazam', 'qualmusica', 'reconhecer'].includes(comando)) {
    const citada = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const aud = citada?.audioMessage || msg.message?.audioMessage;
    const vid = citada?.videoMessage || msg.message?.videoMessage;
    if (!aud && !vid) return responder('🎧 Responda a um *áudio* ou *vídeo* com *' + p + comando + '*!');

    await reagir('🎧');
    const id = Date.now();
    const inF = './dados/rec_in_' + id + (vid ? '.mp4' : '.ogg');
    const wavF = './dados/rec_out_' + id + '.wav';

    try {
      const buf = await downloadMediaMessage(citada ? { message: citada } : msg, 'buffer', {});
      fs.writeFileSync(inF, buf);

      await new Promise((resolve, reject) => {
        exec('ffmpeg -y -i ' + inF + ' -t 18 -ar 16000 -ac 1 ' + wavF, (err) => err ? reject(err) : resolve());
      });

      if (comando === 'transcrever' || comando === 'stt') {
        const textoFalado = await transcreverAudioGemini(wavF);
        if (fs.existsSync(inF)) fs.unlinkSync(inF);
        if (fs.existsSync(wavF)) fs.unlinkSync(wavF);
        if (!textoFalado) return responder('❌ Não consegui transcrever este áudio (verifique a chave *geminiKey* no config.js ou tente um áudio mais nítido).');
        return responder('📝 *TRANSCRIÇÃO DO ÁUDIO:*\n\n_' + textoFalado + '_');
      }

      // Modo *shazam / *qualmusica
      let identificado = null;
      try {
        const b64 = fs.readFileSync(wavF).toString('base64');
        const resp = await perguntarIA('Identifique exatamente qual música está tocando neste áudio. Responda APENAS no formato: Nome da Música - Nome do Artista. Se não reconhecer com certeza, responda: DESCONHECIDA', { mime_type: 'audio/wav', data: b64 });
        if (resp && !resp.includes('DESCONHECIDA')) identificado = resp;
      } catch {}

      if (fs.existsSync(inF)) fs.unlinkSync(inF);
      if (fs.existsSync(wavF)) fs.unlinkSync(wavF);

      if (!identificado) return responder('❌ Não consegui reconhecer essa música com certeza. Tente gravar um trecho mais limpo do refrão!');

      const busca = await yts(identificado);
      const vidYt = busca?.videos?.[0];
      const extraYt = vidYt ? '\n👤 *Canal:* ' + vidYt.author.name + '\n🔗 *Link:* ' + vidYt.url : '';
      return responder('🎵 *MÚSICA RECONHECIDA!*\n\n🎶 *Título:* *' + identificado + '*' + extraYt);
    } catch {
      if (fs.existsSync(inF)) fs.unlinkSync(inF);
      if (fs.existsSync(wavF)) fs.unlinkSync(wavF);
      return responder('❌ Erro ao processar o áudio para reconhecimento.');
    }
  }

  return false;
}

module.exports = { comandosReconhecer };
