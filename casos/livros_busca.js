const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const PENDENTES_LIVROS = new Map();

function buscarPdfsArchive(termo) {
  const proto = 'https:' + '//';
  const q = encodeURIComponent(`(${termo}) AND mediatype:texts AND format:"Text PDF"`);
  const url = proto + 'archive.' + 'org/advancedsearch.php?q=' + q + '&fl[]=identifier,title,creator,year,language&rows=6&page=1&output=json';
  const out = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '12', '-A', 'AlliumBot/1.0', url], { encoding: 'utf8' });
  const j = JSON.parse(out || '{}');
  return (j?.response?.docs || []).slice(0, 5);
}

function descobrirArquivoPdf(identifier) {
  const proto = 'https:' + '//';
  const metaUrl = proto + 'archive.' + 'org/metadata/' + encodeURIComponent(identifier) + '/files';
  const out = execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '10', '-A', 'AlliumBot/1.0', metaUrl], { encoding: 'utf8' });
  const j = JSON.parse(out || '{}');
  const files = Array.isArray(j?.result) ? j.result : [];
  const pdf = files.find(f => String(f.name || '').toLowerCase().endsWith('.pdf') && Number(f.size || 0) > 10000 && Number(f.size || 0) < 45 * 1024 * 1024);
  if (!pdf) return null;
  return proto + 'archive.' + 'org/download/' + encodeURIComponent(identifier) + '/' + encodeURIComponent(pdf.name);
}

async function comandoLivrosBusca({ sock, from, msg, comando, texto, responder, reagir }) {
  const rawTxt = (msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '').trim();
  const remetente = msg?.key?.participant || msg?.key?.remoteJid || from;
  const chave = from + '_' + remetente;

  // 1. Intercepta escolha numérica (1 a 5) da lista de livros
  if (PENDENTES_LIVROS.has(chave)) {
    const num = rawTxt.replace(/^[^0-9]+/, '').trim();
    if (['1', '2', '3', '4', '5'].includes(num)) {
      const pend = PENDENTES_LIVROS.get(chave);
      const escolhido = pend.lista[Number(num) - 1];
      if (escolhido) {
        PENDENTES_LIVROS.delete(chave);
        await reagir('📥');
        await responder('⏳ Baixando *' + (escolhido.title || 'Livro') + '* em PDF...');

        const tmpPdf = path.join('./dados', 'livro_' + Date.now() + '.pdf');
        try {
          const pdfUrl = descobrirArquivoPdf(escolhido.identifier);
          if (!pdfUrl) return responder('❌ Esse item não possui arquivo PDF direto disponível. Tente outro número da lista!');

          execFileSync('curl', ['-4', '-s', '-L', '-k', '--max-time', '60', '-A', 'AlliumBot/1.0', pdfUrl, '-o', tmpPdf]);
          if (!fs.existsSync(tmpPdf) || fs.statSync(tmpPdf).size < 10000) {
            return responder('❌ Falha ao baixar o PDF. Tente outro item da lista!');
          }

          const nomeArq = String(escolhido.title || 'livro').replace(/[\\/:*?"<>|]/g, '').slice(0, 60).trim() + '.pdf';
          await sock.sendMessage(from, {
            document: fs.readFileSync(tmpPdf),
            mimetype: 'application/pdf',
            fileName: nomeArq,
            caption: '📚 *' + escolhido.title + '*\n✍️ *Autor:* ' + (escolhido.creator || 'Desconhecido')
          }, { quoted: msg });
          return true;
        } catch {
          return responder('❌ Erro ao baixar o PDF agora. Tente outro número!');
        } finally {
          try { if (fs.existsSync(tmpPdf)) fs.unlinkSync(tmpPdf); } catch {}
        }
      }
    }
  }

  if (!['livro', 'livros', 'ler', 'pdf', 'book'].includes(comando)) return false;

  const query = (rawTxt ? rawTxt.replace(/^\S+\s*/, '') : (texto || '')).trim();
  if (!query) {
    return responder('📚 Digite o nome do livro ou assunto!\nEx: *' + '*livro Dom Casmurro* ou *' + '*livro Machado de Assis*');
  }

  await reagir('📚');
  try {
    const docs = buscarPdfsArchive(query);
    if (!docs.length) {
      return responder('❌ Não encontrei livros em PDF livre com *"' + query + '"*. Tente outro título ou autor!');
    }

    PENDENTES_LIVROS.set(chave, { lista: docs, expira: Date.now() + 180000 });

    const linhas = docs.map((d, i) => {
      const autor = Array.isArray(d.creator) ? d.creator[0] : (d.creator || 'Autor desconhecido');
      const ano = d.year ? ' (' + d.year + ')' : '';
      return '*' + (i + 1) + '.* *' + (d.title || 'Sem título').slice(0, 55) + '*' + ano + '\n   ✍️ _' + String(autor).slice(0, 40) + '_';
    }).join('\n\n');

    return responder(
      '📚 *LIVROS EM PDF ENCONTRADOS:*\n\n' +
      linhas + '\n\n' +
      '👉 *Responda com o número (1 a ' + docs.length + ')* para receber o *PDF* direto aqui!'
    );
  } catch {
    return responder('❌ Erro ao consultar o acervo de livros agora.');
  }
}

module.exports = { comandoLivrosBusca };
