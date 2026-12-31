const fs = require('fs');
const crypto = require('crypto');
const ESTOQUE_PATH = './dados/estoque_global_12h.json';

const TODOS_ITENS_LOJA = [
  { id: '1',  nome: 'Amuleto de Alho 🛡️',      desc: 'Bloqueia 1 roubo/assalto',           preco: 500,   campo: 'escudo',      add: 1 },
  { id: '2',  nome: 'Cruz Consagrada ✝️',       desc: 'Sela alvo por +10 min',              preco: 1500,  campo: 'cruzes',      add: 1 },
  { id: '3',  nome: 'Capa das Sombras 🧥',      desc: 'Sobe chance de roubo p/ 80%',        preco: 1800,  campo: 'capas',       add: 1 },
  { id: '4',  nome: 'Crucifixo de Ouro ⚜️',     desc: 'Sela alvo por +30 min',              preco: 4500,  campo: 'crucifixos',  add: 1 },
  { id: '5',  nome: 'Água Benta 💧',            desc: 'Liberta alguém (*libertar @u)',       preco: 2500,  campo: 'aguasBentas', add: 1 },
  { id: '6',  nome: 'Chicote Sangrento 🪢',     desc: '+50% 🩸 nas próx. 3 caçadas',        preco: 3500,  campo: 'chicotes',    add: 3 },
  { id: '7',  nome: 'Bíblia do Rei 📕',         desc: 'Reflete o próx. roubo com multa',    preco: 4000,  campo: 'biblias',     add: 1 },
  { id: '8',  nome: 'Trevo Carmesim 🍀',        desc: '+15% sorte na próx. aposta',         preco: 5500,  campo: 'trevos',      add: 1 },
  { id: '9',  nome: 'Coroa Vazia 👑',           desc: '+20% XP permanente (até 5x)',        preco: 15000, campo: 'coroas',      add: 1 },
  { id: '10', nome: 'Máscara de Pedra 🗿',      desc: '+40% 🩸 no retorno do *afk',         preco: 12000, campo: 'mascaras',    add: 1 },
  { id: '11', nome: 'Pacto de Sangue 📜',       desc: 'Devolve 50% se perder aposta',       preco: 10000, campo: 'pactos',      add: 1 },
  { id: '12', nome: 'Tomo Vazio 📘',            desc: 'Zera cooldowns (*tomo)',              preco: 8500,  campo: 'tomos',       add: 1 },
  { id: '13', nome: 'Anel de Prata 💍',         desc: 'Dobra o próximo *diario',            preco: 9000,  campo: 'aneis',       add: 1 },
  { id: '14', nome: 'Candelabro Sombrio 🕯️',    desc: 'Aumenta chance de Jackpot',          preco: 7500,  campo: 'candelabros', add: 1 },
  { id: '15', nome: 'Lâmina Cruzada 🪃',        desc: '60% chance salvar na *masmorra',     preco: 9500,  campo: 'laminas',     add: 1 },
  { id: '16', nome: 'Elixir Imortalidade 🧪',   desc: 'Impede zerar saldo na derrota',      preco: 25000, campo: 'elixires',    add: 1 },
  { id: '17', nome: 'Espelho Sombrio 🪞',       desc: 'Copia título ou reflete selo',       preco: 14000, campo: 'espelhos',    add: 1 },
  { id: '18', nome: 'Ampulheta Carmesim ⌛',    desc: 'Relíquia temporal rara',             preco: 11000, campo: 'ampulhetas',  add: 1 },
  { id: '19', nome: 'Orbe da Lua Cheia 🌕',     desc: '2x na próx. caça (*luacheia)',       preco: 16000, campo: 'orbes',       add: 1 }
];

function lerEstoqueGlobal12h(forcarReset = false) {
  const janela = Math.floor(Date.now() / (12 * 3600000));
  const minsRest = Math.ceil(((janela + 1) * 12 * 3600000 - Date.now()) / 60000);
  let dados = fs.existsSync(ESTOQUE_PATH) ? JSON.parse(fs.readFileSync(ESTOQUE_PATH, 'utf8')) : null;
  if (!dados || dados.janela !== janela || forcarReset) {
    const estoque = {};
    for (const it of TODOS_ITENS_LOJA) estoque[it.id] = crypto.randomInt(0, 6);
    const caixas = { comum: 10, epica: 5, lendaria: 2, mitica: 1 };
    dados = { janela, estoque, caixas };
    if (!dados.caixas) dados.caixas = { comum: 10, epica: 5, lendaria: 2, mitica: 1 };
    fs.writeFileSync(ESTOQUE_PATH, JSON.stringify(dados, null, 2));
  }
  return { janela, minsRest, estoque: dados.estoque, caixas: dados.caixas || { comum: 10, epica: 5, lendaria: 2, mitica: 1 }, itens: TODOS_ITENS_LOJA };
}

function baixarEstoqueGlobal12h(id, qtd) {
  const d = lerEstoqueGlobal12h(false);
  d.estoque[id] = Math.max(0, (d.estoque[id] || 0) - qtd);
  fs.writeFileSync(ESTOQUE_PATH, JSON.stringify({ janela: d.janela, estoque: d.estoque, caixas: d.caixas }, null, 2));
}

module.exports = { TODOS_ITENS_LOJA, lerEstoqueGlobal12h, baixarEstoqueGlobal12h, getRotacaoAtual: lerEstoqueGlobal12h };
