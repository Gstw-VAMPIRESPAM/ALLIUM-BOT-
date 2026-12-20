const TABELA_NIVEL_PET = {
  1:  { custo: 1000,         caca: 10,  sorte: 0,  lucro: 0 },
  2:  { custo: 10000,        caca: 20,  sorte: 5,  lucro: 0 },
  3:  { custo: 100000,       caca: 30,  sorte: 5,  lucro: 0 },
  4:  { custo: 1000000,      caca: 40,  sorte: 10, lucro: 0 },
  5:  { custo: 10000000,     caca: 50,  sorte: 10, lucro: 1 },
  6:  { custo: 10000000,     caca: 60,  sorte: 15, lucro: 5 },
  7:  { custo: 100000000,    caca: 70,  sorte: 15, lucro: 5 },
  8:  { custo: 1000000000,   caca: 80,  sorte: 20, lucro: 10 },
  9:  { custo: 10000000000,  caca: 90,  sorte: 20, lucro: 10 },
  10: { custo: 100000000000, caca: 100, sorte: 25, lucro: 15 }
};

const FAMILIARES_POOL = [
  { id: 'humano',    nome: 'Humano de Estimação 🧍',   raridade: '⚪ Comum',    peso: 40, desc: '+1.000 🩸 a cada 10 min (*coletarpet)' },
  { id: 'morcego',   nome: 'Morcego Abissal 🦇',       raridade: '⚪ Comum',    peso: 38, desc: '2 caçadas sem cooldown + 10% no *afk' },
  { id: 'rato',      nome: 'Rato de Catacumba 🐀',     raridade: '⚪ Comum',    peso: 36, desc: '+8% de sangue extra ao coletar *diario' },
  { id: 'coruja',    nome: 'Coruja Noturna 🦉',        raridade: '⚪ Comum',    peso: 35, desc: '+12% de XP ganho em jogos e caçadas' },
  { id: 'sapo',      nome: 'Sapo Alquimista 🐸',       raridade: '⚪ Comum',    peso: 34, desc: '+5% de chance ao forjar relíquias (*forjar)' },
  { id: 'esqueleto', nome: 'Esqueleto Guardião 💀',    raridade: '🔵 Raro',     peso: 14, desc: 'A cada 20 min, evita perda na próx. derrota' },
  { id: 'lobo',      nome: 'Lobo das Sombras 🐺',      raridade: '🔵 Raro',     peso: 12, desc: '15% bloqueia Cruz/Roubo e -10% dano prata' },
  { id: 'aranha',    nome: 'Viúva Carmesim 🕷️',        raridade: '🔵 Raro',     peso: 11, desc: '+12% chance de sucesso ao usar *roubar' },
  { id: 'serpente',  nome: 'Víbora Funestus 🐍', raridade: '🔵 Raro',     peso: 10, desc: '+5% de rendimento extra ao resgatar *investir' },
  { id: 'pantera',   nome: 'Pantera Umbral 🐆',        raridade: '🔵 Raro',     peso: 9,  desc: 'Aumenta em +15% o sangue obtido no *cacar' },
  { id: 'corvo',     nome: 'Corvo Morión 🐦‍⬛',      raridade: '🟣 Épico',    peso: 4,  desc: 'A cada 20 min, 1% chance de achar 10% do seu saldo' },
  { id: 'goblin',    nome: 'Goblin Gatuno 👺',         raridade: '🟣 Épico',    peso: 3.5,desc: 'Ao roubar, 1% chance de levar 1% do saldo total' },
  { id: 'gargula',   nome: 'Gárgula de Obsidiana 🗿',  raridade: '🟣 Épico',    peso: 3,  desc: 'Reduz em 25% o tempo de espera das caçadas' },
  { id: 'banshee',   nome: 'Banshee Espectral 👻',     raridade: '🟣 Épico',    peso: 2.5,desc: 'Devolve 15% da aposta perdida no *rr / *slots' },
  { id: 'quimeras',  nome: 'Quimera de Sangue 🦁',     raridade: '🟣 Épico',    peso: 2.2,desc: '+10% de bônus nos cofres de guerra do clã' },
  { id: 'lobisomem', nome: 'Filhote de Lobisomem 🌕',  raridade: '🟡 Lendário', peso: 0.8,desc: '1x/24h ativa Lua Cheia (+20% sorte por 20 min)' },
  { id: 'fenix',     nome: 'Fênix de Cinzas 🔥',       raridade: '🟡 Lendário', peso: 0.6,desc: '1x/12h revive seu saldo em 30% se zerar apostando' },
  { id: 'dragao',    nome: 'Dragão Abissal 🐉',        raridade: '🟡 Lendário', peso: 0.4,desc: '+15% lucro passivo permanente em todas as vitórias' },
  { id: 'ceifador',  nome: 'Ceifador Espectral ☠️',    raridade: '👑 Mítico',   peso: 0.25,desc: '+25% de lucro em vitórias no *rr e *casada' },
  { id: 'urubu',     nome: 'Urubu do Pix 🦅💸',        raridade: '👑 Mítico',   peso: 0.2,desc: 'Responda vitória (*urubudopix): 1% chance de levar 50%' }
];

const PRECOS_CAIXA = {
  comum: 1000000,          // 1 milhão
  epica: 50000000,         // 50 milhões
  lendaria: 2500000000,    // 2,5 bilhões
  mitica: 100000000000     // 100 bilhões
};

const CUSTO_SLOT_2 = 100000000000000000; // 100 Quadrilhões

function sortearCaixaPet(tipo, qtdPetsPossuidos = 0) {
  const baseVazia = { comum: 0.58, epica: 0.38, lendaria: 0.22, mitica: 0.10 }[tipo] ?? 0.55;
  const chanceVazia = Math.min(0.90, baseVazia + qtdPetsPossuidos * 0.05);
  if (Math.random() < chanceVazia) return null;

  let pool = FAMILIARES_POOL.map(f => ({ ...f }));
  if (tipo === 'comum') {
    pool = pool.map(f => ({
      ...f,
      peso: f.raridade.includes('Comum') ? f.peso : f.raridade.includes('Raro') ? f.peso * 0.10 : f.peso * 0.004
    }));
  } else if (tipo === 'epica') {
    pool = pool.map(f => ({
      ...f,
      peso: f.raridade.includes('Comum') ? f.peso * 0.15 : f.raridade.includes('Lendário') || f.raridade.includes('Mítico') ? f.peso * 0.08 : f.peso
    }));
  } else if (tipo === 'lendaria') {
    pool = pool.filter(f => !f.raridade.includes('Comum'));
  } else if (tipo === 'mitica') {
    pool = pool.filter(f => f.raridade.includes('Épico') || f.raridade.includes('Lendário') || f.raridade.includes('Mítico'));
  }

  const soma = pool.reduce((s, f) => s + f.peso, 0);
  let r = Math.random() * soma;
  for (const f of pool) {
    if (r < f.peso) return { ...f, nivel: 1 };
    r -= f.peso;
  }
  return { ...pool[0], nivel: 1 };
}

module.exports = { TABELA_NIVEL_PET, FAMILIARES_POOL, PRECOS_CAIXA, CUSTO_SLOT_2, sortearCaixaPet };
