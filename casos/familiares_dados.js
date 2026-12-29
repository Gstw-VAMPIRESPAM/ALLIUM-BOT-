const TABELA_NIVEL_PET = {
  1: { custo: 600, caca: 12, sorte: 2, lucro: 1 }, 2: { custo: 6000, caca: 24, sorte: 6, lucro: 2 },
  3: { custo: 60000, caca: 36, sorte: 8, lucro: 3 }, 4: { custo: 600000, caca: 48, sorte: 12, lucro: 4 },
  5: { custo: 6000000, caca: 60, sorte: 14, lucro: 6 }, 6: { custo: 30000000, caca: 72, sorte: 18, lucro: 8 },
  7: { custo: 150000000, caca: 84, sorte: 20, lucro: 11 }, 8: { custo: 600000000, caca: 96, sorte: 24, lucro: 14 },
  9: { custo: 6000000000, caca: 110, sorte: 26, lucro: 17 }, 10: { custo: 30000000000, caca: 125, sorte: 30, lucro: 20 }
};

const FAMILIARES_POOL = [
  { id: 'humano', nome: 'Humano de Estimação 🧍', raridade: '⚪ Comum', peso: 40, desc: '+1.000 🩸 x Nível/★ a cada 10 min (*coletarpet)' },
  { id: 'morcego', nome: 'Morcego Abissal 🦇', raridade: '⚪ Comum', peso: 38, desc: '+10% no *afk (amplificado por Nível/★)' },
  { id: 'rato', nome: 'Rato de Catacumba 🐀', raridade: '⚪ Comum', peso: 36, desc: '+8% de sangue extra ao coletar *diario' },
  { id: 'coruja', nome: 'Coruja Noturna 🦉', raridade: '⚪ Comum', peso: 35, desc: '+12% XP e +6s a +20s no *anagrama (x Nível/★)' },
  { id: 'sapo', nome: 'Sapo Alquimista 🐸', raridade: '⚪ Comum', peso: 34, desc: '+5% de chance ao forjar relíquias' },
  { id: 'esqueleto', nome: 'Esqueleto Guardião 💀', raridade: '🔵 Raro', peso: 14, desc: 'A cada 20 min, evita perda na próx. derrota' },
  { id: 'lobo', nome: 'Lobo das Sombras 🐺', raridade: '🔵 Raro', peso: 12, desc: '15% bloqueia Cruz/Roubo e -10% dano' },
  { id: 'aranha', nome: 'Viúva Carmesim 🕷️', raridade: '🔵 Raro', peso: 11, desc: '+12% chance de sucesso ao usar *roubar' },
  { id: 'serpente', nome: 'Víbora Funestus 🐍', raridade: '🔵 Raro', peso: 10, desc: '+5% rendimento extra no *resgatar' },
  { id: 'pantera', nome: 'Pantera Umbral 🐆', raridade: '🔵 Raro', peso: 9, desc: '+15% sangue no *cacar (x Nível/★)' },
  { id: 'alquimista_pet', nome: 'Espírito Alquimista 🕯️', raridade: '🔵 Raro', peso: 9, desc: '10% a 30% de desconto na Loja Global 12h' },
  { id: 'wojtek', nome: 'Urso Wojtek 🐻', raridade: '🟣 Épico', peso: 3.5, desc: 'Soma +2~5 base (teto +12 x Nv/★) no dado de Guerra/Domínio' },
  { id: 'guerrilheiro', nome: 'Pequeno Guerrilheiro 🦝', raridade: '🟣 Épico', peso: 3.2, desc: '25%~60% repele roubo/snatch/saque sem gastar Alho/Espelho' },
  { id: 'golem', nome: 'Golem de Basalto 🗿', raridade: '🟣 Épico', peso: 3.0, desc: '+15%~40% defesa nos Territórios do seu clã' },
  { id: 'morcego_esc', nome: 'Morcego Escarlate 🦇🩸', raridade: '🟣 Épico', peso: 2.8, desc: '+15%~40% chance de escapar de armadilha na *masmorra' },
  { id: 'leviata', nome: 'Leviatã Abissal 🦀', raridade: '🟣 Épico', peso: 2.6, desc: '+20%~55% lucro e peso (kg) na pesca (*pescar)' },
  { id: 'corvo', nome: 'Corvo Morión 🐦‍⬛', raridade: '🟣 Épico', peso: 2.5, desc: 'A cada 20 min, chance de achar 10% do saldo' },
  { id: 'banshee', nome: 'Banshee Espectral 👻', raridade: '🟣 Épico', peso: 2.4, desc: 'Devolve 15% da aposta perdida no *rr / *slots' },
  { id: 'quimeras', nome: 'Quimera de Sangue 🦁', raridade: '🟣 Épico', peso: 2.2, desc: '+10% bônus nos cofres de guerra do clã' },
  { id: 'raposa', nome: 'Raposa da Ganância 🦊', raridade: '🟡 Lendário', peso: 0.7, desc: 'Libera *snatch (Caçada da Raposa) contra jogadores ou clãs' },
  { id: 'serpente_dourada', nome: 'Serpente Dourada 🐍✨', raridade: '🟡 Lendário', peso: 0.65, desc: 'Sobe juros do *investir de 4%/h para até 6.5%/h' },
  { id: 'cerbero', nome: 'Cão Infernal Cérbero 🐺🔥', raridade: '🟡 Lendário', peso: 0.6, desc: '+15%~40% dano de anime em Bosses e Arena PvP' },
  { id: 'lobisomem', nome: 'Filhote de Lobisomem 🌕', raridade: '🟡 Lendário', peso: 0.55, desc: '1x/24h ativa Lua Cheia (+20% sorte por 20 min)' },
  { id: 'fenix', nome: 'Fênix de Cinzas 🔥', raridade: '🟡 Lendário', peso: 0.5, desc: '1x/12h revive saldo em 30% se zerar apostando' },
  { id: 'dragao', nome: 'Dragão Abissal 🐉', raridade: '🟡 Lendário', peso: 0.45, desc: '+15% lucro passivo permanente em vitórias' },
  { id: 'tigrinho', nome: 'Tigrinho da Fortuna 🐯', raridade: '👑 Mítico', peso: 0.22, desc: 'Solta a Cartinha (+80% Jackpot 60s: Pessoal, Grupo ou Global)' },
  { id: 'hidra', nome: 'Hidra de Valáquia 🐉👑', raridade: '👑 Mítico', peso: 0.2, desc: '+4~8 dado Guerra/Domínio (teto +16) + até +50% renda de Territórios' },
  { id: 'ceifador', nome: 'Ceifador Espectral ☠️', raridade: '👑 Mítico', peso: 0.2, desc: '+25% lucro em vitórias no *rr e *casada' },
  { id: 'urubu', nome: 'Urubu do Pix 🦅💸', raridade: '👑 Mítico', peso: 0.18, desc: 'Responda vitória (*urubudopix): chance de levar 50%' }
];

const PRECOS_CAIXA = { comum: 1000000, epica: 50000000, lendaria: 2500000000, mitica: 100000000000 };
const CUSTO_SLOT_2 = 100000000000000000;

function calcularPoderPet(pet) {
  const nv = pet?.nivel || 1;
  const asc = pet?.ascensao || 0;
  return 1 + (nv - 1) * 0.12 + asc * 0.40; // Escala aprimorada x Level e x Ascensão ★
}

function sortearCaixaPet(tipo, qtdPets = 0) {
  const baseVazia = { comum: 0.55, epica: 0.35, lendaria: 0.20, mitica: 0.08 }[tipo] ?? 0.50;
  if (Math.random() < Math.min(0.88, baseVazia + qtdPets * 0.04)) return null;
  let pool = FAMILIARES_POOL.map(f => ({ ...f }));
  if (tipo === 'comum') pool = pool.map(f => ({ ...f, peso: f.raridade.includes('Comum') ? f.peso : f.raridade.includes('Raro') ? f.peso * 0.12 : f.peso * 0.005 }));
  else if (tipo === 'epica') pool = pool.map(f => ({ ...f, peso: f.raridade.includes('Comum') ? f.peso * 0.12 : (f.raridade.includes('Lendário') || f.raridade.includes('Mítico')) ? f.peso * 0.10 : f.peso }));
  else if (tipo === 'lendaria') pool = pool.filter(f => !f.raridade.includes('Comum'));
  else if (tipo === 'mitica') pool = pool.filter(f => f.raridade.includes('Épico') || f.raridade.includes('Lendário') || f.raridade.includes('Mítico'));
  const soma = pool.reduce((s, f) => s + f.peso, 0);
  let r = Math.random() * soma;
  for (const f of pool) { if (r < f.peso) return { ...f, nivel: 1, ascensao: 0 }; r -= f.peso; }
  return { ...pool[0], nivel: 1, ascensao: 0 };
}

module.exports = { TABELA_NIVEL_PET, FAMILIARES_POOL, PRECOS_CAIXA, CUSTO_SLOT_2, calcularPoderPet, sortearCaixaPet };
