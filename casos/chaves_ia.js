const { GoogleGenAI } = require('@google/genai');
const config = require('../config');
const { lerConfig, salvarConfig } = require('./sistema');

let ponteiro = 0;
let ponteiroProf = 0;

function obterListaChaves(grupo = 'geral') {
  const cfg = lerConfig();
  if (grupo === 'professor' && Array.isArray(cfg.profKeys) && cfg.profKeys.length > 0) {
    return cfg.profKeys.slice(0, 4);
  }
  const lista = Array.isArray(cfg.apiKeys) ? [...cfg.apiKeys] : [];
  if (config.geminiKey && !lista.includes(config.geminiKey)) lista.unshift(config.geminiKey);
  return lista.slice(0, 8);
}

async function chamarComChave(chave, prompt, inlineAudio) {
  const ai = new GoogleGenAI({ apiKey: chave });
  const contents = inlineAudio
    ? [prompt, { inlineData: { mimeType: inlineAudio.mime_type, data: inlineAudio.data } }]
    : prompt;

  const res = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents
  });
  if (res?.text) return res.text.trim();
  throw new Error('Sem resposta');
}

async function perguntarIA(prompt, inlineAudio = null, grupo = 'geral') {
  const chaves = obterListaChaves(grupo);
  if (!chaves.length) throw new Error('Nenhuma chave cadastrada');

  const total = chaves.length;
  const inicio = (grupo === 'professor' ? ponteiroProf++ : ponteiro++) % total;

  for (let i = 0; i < total; i++) {
    try {
      const resp = await chamarComChave(chaves[(inicio + i) % total], prompt, inlineAudio);
      if (resp) return resp;
    } catch {}
  }
  throw new Error('Falha nas chaves');
}

async function comandosChavesIa(comando, args, isDono, responder, reagir) {
  const p = config.prefixo;
  if (!['addkey', 'addkeyprof', 'verkeys', 'delkey', 'testarkeys'].includes(comando)) return false;
  if (!isDono) return responder('🚫 Apenas o Criador!');
  const cfg = lerConfig();
  if (!Array.isArray(cfg.apiKeys)) cfg.apiKeys = [];
  if (!Array.isArray(cfg.profKeys)) cfg.profKeys = [];

  if (comando === 'addkey' || comando === 'addkeyprof') {
    const ehProf = comando === 'addkeyprof';
    const arr = ehProf ? cfg.profKeys : cfg.apiKeys;
    const max = ehProf ? 4 : 8;
    const nova = (args[0] || '').trim();
    if (!nova || nova.length < 10) return responder('🔑 Use: *' + p + comando + ' [CHAVE]*');
    if (arr.includes(nova)) return responder('⚠️ Essa chave já está salva!');
    if (arr.length >= max) return responder('⚠️ Limite de ' + max + ' chaves atingido!');
    arr.push(nova);
    salvarConfig(cfg);
    return responder('✅ Chave ' + (ehProf ? 'do *Professor* ' : '') + '*#' + arr.length + '/' + max + '* salva!');
  }

  if (comando === 'verkeys') {
    const gTxt = cfg.apiKeys.map((k, i) => '*' + (i + 1) + '.* `' + k.slice(0, 6) + '...' + k.slice(-4) + '`').join('\n') || '_Nenhuma_';
    const pTxt = cfg.profKeys.map((k, i) => '*' + (i + 1) + '.* `' + k.slice(0, 6) + '...' + k.slice(-4) + '`').join('\n') || '_Usando chaves principais_';
    return responder('🔑 *CHAVES GERAIS (' + cfg.apiKeys.length + '/8):*\n' + gTxt + '\n\n🎓 *CHAVES PROFESSOR (' + cfg.profKeys.length + '/4):*\n' + pTxt);
  }

  if (comando === 'testarkeys') {
    await reagir('⏳');
    const todas = [...cfg.apiKeys.map(k => ({ t: 'Geral', k })), ...cfg.profKeys.map(k => ({ t: 'Prof', k }))];
    if (!todas.length) return responder('⚠️ Nenhuma chave salva.');
    let rel = '🧪 *TESTE DAS CHAVES:*\n\n';
    for (let i = 0; i < todas.length; i++) {
      try {
        await chamarComChave(todas[i].k, 'OK', null);
        rel += '*' + (i + 1) + ' (' + todas[i].t + ').* ✅ Ativa!\n';
      } catch (e) {
        rel += '*' + (i + 1) + ' (' + todas[i].t + ').* ❌ Erro\n';
      }
    }
    return responder(rel.trim());
  }

  if (comando === 'delkey') {
    const idx = parseInt(args[0]) - 1;
    if (isNaN(idx) || !cfg.apiKeys[idx]) return responder('❌ Número inválido!');
    cfg.apiKeys.splice(idx, 1);
    salvarConfig(cfg);
    return responder('🗑️ Chave removida!');
  }
  return false;
}

module.exports = { perguntarIA, comandosChavesIa };
