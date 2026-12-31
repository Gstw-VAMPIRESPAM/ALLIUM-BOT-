const fs = require('fs');
const crypto = require('crypto');
const PATH_GRUPOS_PESCA = './dados/grupos_pesca.json';

const AREAS_PESCA = {
  '1': { id: 'lago', nome: 'Lago Abissal 🌊', custo: 0, multPeso: 1, multVal: 1, minTier: 0 },
  '2': { id: 'mangue', nome: 'Manguezal Sombrio 🌿', custo: 50000, multPeso: 3, multVal: 2.5, minTier: 2 },
  '3': { id: 'fossa', nome: 'Fossa das Marianas 🕳️', custo: 5000000, multPeso: 18, multVal: 12, minTier: 5 },
  '4': { id: 'cosmico', nome: 'Mar Cósmico Astral 🌌', custo: 500000000, multPeso: 95, multVal: 65, minTier: 9 }
};

const PEIXES_COMPLETOS = [
  { nome: '🐟 Sardinha das Trevas', val: 4500, xp: 40, peso: 22, kgBase: 4 },
  { nome: '🦀 Caranguejo de Osso', val: 8000, xp: 55, peso: 18, kgBase: 8 },
  { nome: '🐠 Carpa Carmesim', val: 14000, xp: 80, peso: 15, kgBase: 16 },
  { nome: '🦑 Lula Espectral', val: 24000, xp: 110, peso: 12, kgBase: 35 },
  { nome: '🐡 Baiacu Venenoso', val: 35000, xp: 140, peso: 10, kgBase: 60 },
  { nome: '🐍 Enguia Elétrica Abissal', val: 52000, xp: 180, peso: 8, kgBase: 140 },
  { nome: '🐊 Jacaré de Obsidiana', val: 78000, xp: 240, peso: 6, kgBase: 420 },
  { nome: '🦈 Tubarão Fantasma', val: 120000, xp: 320, peso: 4.5, kgBase: 1200 },
  { nome: '🐋 Baleia Esqueleto', val: 185000, xp: 450, peso: 3.2, kgBase: 4500 },
  { nome: '🐙 Kraken Jovem', val: 290000, xp: 600, peso: 2.2, kgBase: 9500 },
  { nome: '🧜‍♂️ Tritão Amaldiçoado', val: 450000, xp: 800, peso: 1.6, kgBase: 14000 },
  { nome: '🦕 Plesiossauro Abissal', val: 620000, xp: 1000, peso: 1.2, kgBase: 26000 },
  { nome: '🐉 Leviatã Ancestral (MÍTICO)', val: 950000, xp: 1400, peso: 0.9, kgBase: 55000, raro: true },
  { nome: '🌊 Serpente de Midgard (LENDÁRIO)', val: 1800000, xp: 2200, peso: 0.55, kgBase: 120000, raro: true },
  { nome: '👁️ Olho do Abismo (DIVINO)', val: 3500000, xp: 3800, peso: 0.3, kgBase: 280000, raro: true },
  { nome: '👑 Cthulhu: Terror Primordial (OCULTO)', val: 8000000, xp: 6500, peso: 0.15, kgBase: 650000, raro: true },
  { nome: '🌌 Baleia Estelar de Andrômeda (CÓSMICO)', val: 20000000, xp: 12000, peso: 0.08, kgBase: 1500000, raro: true }
];

const EVENTOS_PESCA = [
  { nome: '☀️ Céu Calmo', multVal: 1.0, multRar: 1.0, multPeso: 1.0 },
  { nome: '🌊 Maré Alta', multVal: 1.3, multRar: 1.15, multPeso: 1.4 },
  { nome: '✨ Cardume Dourado', multVal: 1.8, multRar: 1.25, multPeso: 1.1 },
  { nome: '🩸 Chuva de Sangue', multVal: 1.5, multRar: 1.6, multPeso: 1.3 },
  { nome: '🌑 Eclipse Abissal', multVal: 2.2, multRar: 2.0, multPeso: 1.8 }
];

function getMundoPesca() {
  // Relógio da pesca passa 12x mais rápido (5 min reais = 1h no mundo da pesca)
  const totalMinMundo = Math.floor(Date.now() / 5000);
  const hora = Math.floor((totalMinMundo / 60) % 24);
  const min = totalMinMundo % 60;
  const horaStr = String(hora).padStart(2, '0') + ':' + String(min).padStart(2, '0');

  let periodo = '☀️ Dia (+10% peso)', bPeso = 1.1, bRar = 1.0;
  if (hora >= 0 && hora < 5) { periodo = '🌑 Madrugada Carmesim (+45% raros)'; bPeso = 1.25; bRar = 1.45; }
  else if (hora >= 17 && hora < 20) { periodo = '🌅 Crepúsculo (+20% sorte)'; bPeso = 1.15; bRar = 1.20; }
  else if (hora >= 20 || hora < 0) { periodo = '🌙 Noite Sombria (+15% raros)'; bPeso = 1.15; bRar = 1.15; }

  const cicloEv = Math.floor(Date.now() / (15 * 60000));
  const ev = EVENTOS_PESCA[cicloEv % EVENTOS_PESCA.length];
  return { horaStr, periodo, bPeso, bRar, evento: ev };
}

function fmtPesoPesca(kg) {
  if (kg >= 1000) return (kg / 1000).toFixed(2).replace('.', ',') + ' toneladas';
  return kg.toFixed(1).replace('.', ',') + ' kg';
}

function registrarGrupoPesca(jid) {
  if (!jid || !jid.endsWith('@g.us')) return;
  const lista = fs.existsSync(PATH_GRUPOS_PESCA) ? JSON.parse(fs.readFileSync(PATH_GRUPOS_PESCA, 'utf8')) : [];
  if (!lista.includes(jid)) { lista.push(jid); fs.writeFileSync(PATH_GRUPOS_PESCA, JSON.stringify(lista)); }
}

function lerGruposPesca() {
  return fs.existsSync(PATH_GRUPOS_PESCA) ? JSON.parse(fs.readFileSync(PATH_GRUPOS_PESCA, 'utf8')) : [];
}

module.exports = { AREAS_PESCA, PEIXES_COMPLETOS, getMundoPesca, fmtPesoPesca, registrarGrupoPesca, lerGruposPesca };
