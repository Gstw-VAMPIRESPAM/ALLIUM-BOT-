const AREAS_PESCA = [
  { id: 'igarape', nome: 'Igarapé Mágico ✨', multPeso: 1.0, multVal: 1.0, minTier: 0, chance: 32 },
  { id: 'lago', nome: 'Lago Abissal 🌊', multPeso: 1.4, multVal: 1.3, minTier: 4, chance: 28 },
  { id: 'mangue', nome: 'Manguezal Sombrio 🌿', multPeso: 2.0, multVal: 1.8, minTier: 10, chance: 18 },
  { id: 'fossa', nome: 'Fossa das Marianas 🕳️', multPeso: 3.5, multVal: 3.0, minTier: 18, chance: 11 },
  { id: 'bermudas', nome: 'Triângulo das Bermudas 🔺', multPeso: 6.5, multVal: 5.5, minTier: 26, chance: 7 },
  { id: 'cosmico', nome: 'Mar Cósmico Astral 🌌', multPeso: 12.0, multVal: 10.0, minTier: 34, chance: 4 }
];

const PEIXES_COMPLETOS = [
  { nome: '🐟 Sardinha das Trevas', val: 4000, xp: 35, peso: 24, kgBase: 3 },
  { nome: '🦀 Caranguejo de Osso', val: 6500, xp: 45, peso: 22, kgBase: 6 },
  { nome: '🐠 Carpa Carmesim', val: 11000, xp: 65, peso: 20, kgBase: 14 },
  { nome: '🐟 Tambaqui Dourado', val: 16000, xp: 85, peso: 18, kgBase: 28 },
  { nome: '🐟 Piranha-Preta Voraz', val: 21000, xp: 100, peso: 17, kgBase: 12 },
  { nome: '🪱 Candiru-Açu', val: 25000, xp: 115, peso: 16, kgBase: 15 },
  { nome: '🦑 Lula Espectral', val: 30000, xp: 130, peso: 15, kgBase: 35 },
  { nome: '🐡 Baiacu Venenoso', val: 36000, xp: 150, peso: 14, kgBase: 55 },
  { nome: '🐟 Dourado Real', val: 44000, xp: 170, peso: 13, kgBase: 42 },
  { nome: '🐟 Surubim Pintado', val: 52000, xp: 190, peso: 12, kgBase: 85 },
  { nome: '🐟 Barramundi Gigante', val: 62000, xp: 215, peso: 11, kgBase: 70 },
  { nome: '🧛 Payara (Peixe-Vampiro)', val: 75000, xp: 250, peso: 10, kgBase: 48 },
  { nome: '🐍 Peixe-Cobra (Snakehead)', val: 88000, xp: 280, peso: 9.5, kgBase: 52 },
  { nome: '⚡ Peixe-Elétrico', val: 105000, xp: 320, peso: 9, kgBase: 95 },
  { nome: '🐍 Enguia Elétrica Abissal', val: 125000, xp: 360, peso: 8.5, kgBase: 140 },
  { nome: '🐂 Peixe-Boi Amazônico', val: 150000, xp: 420, peso: 8, kgBase: 480 },
  { nome: '🐊 Crocodilo de Obsidiana', val: 180000, xp: 480, peso: 7.5, kgBase: 520 },
  { nome: '🐟 Pirarucu (Arapaima)', val: 220000, xp: 550, peso: 7, kgBase: 240 },
  { nome: '🐟 Piraíba Colossal', val: 270000, xp: 630, peso: 6.5, kgBase: 310 },
  { nome: '🐯 Peixe-Tigre-Golias', val: 330000, xp: 720, peso: 6, kgBase: 110 },
  { nome: '🐊 Gar-Aligátor', val: 400000, xp: 820, peso: 5.5, kgBase: 190 },
  { nome: '🐋 Bagre-Europeu (Wels)', val: 480000, xp: 940, peso: 5, kgBase: 290 },
  { nome: '🛸 Arraia-Gigante-de-Água-Doce', val: 580000, xp: 1080, peso: 4.5, kgBase: 600 },
  { nome: '👹 Goonch Devorador', val: 700000, xp: 1250, peso: 4.2, kgBase: 260 },
  { nome: '🐟 Peixe-Gato-Vundu', val: 820000, xp: 1400, peso: 3.9, kgBase: 180 },
  { nome: '🦕 Esturjão-Branco Ancestral', val: 960000, xp: 1600, peso: 3.6, kgBase: 820 },
  { nome: '🌕 Peixe-Lua Oceânico', val: 1150000, xp: 1850, peso: 3.3, kgBase: 2100 },
  { nome: '🦈 Tubarão Fantasma', val: 1350000, xp: 2100, peso: 3.0, kgBase: 2800 },
  { nome: '🐋 Baleia Esqueleto', val: 1600000, xp: 2400, peso: 2.7, kgBase: 6500 },
  { nome: '🐙 Kraken Jovem', val: 1900000, xp: 2800, peso: 2.4, kgBase: 11000 },
  { nome: '🧜‍♂️ Tritão Amaldiçoado', val: 2300000, xp: 3200, peso: 2.1, kgBase: 15000 },
  { nome: '🐎 Kelpie das Águas Negras', val: 2700000, xp: 3700, peso: 1.9, kgBase: 18000 },
  { nome: '🐴 Each-Uisge', val: 3100000, xp: 4200, peso: 1.7, kgBase: 21000 },
  { nome: '🦄 Hipocampo (Hippocampus)', val: 3600000, xp: 4800, peso: 1.5, kgBase: 24000 },
  { nome: '🐎 Nykur Nórdico', val: 4100000, xp: 5400, peso: 1.4, kgBase: 27000 },
  { nome: '🌊 Ceffyl Dŵr', val: 4700000, xp: 6000, peso: 1.3, kgBase: 30000 },
  { nome: '🔥 Morvarc\'h Abissal', val: 5400000, xp: 6800, peso: 1.2, kgBase: 34000 },
  { nome: '💀 Nuckelavee', val: 6200000, xp: 7600, peso: 1.1, kgBase: 39000 },
  { nome: '👻 Nuggle & Tangie', val: 7000000, xp: 8500, peso: 1.0, kgBase: 44000 },
  { nome: '🐴 Bäckahäst & Cabbyl-Ushtey', val: 7900000, xp: 9500, peso: 0.9, kgBase: 50000 },
  { nome: '⚡ Enbarr Lendário', val: 9000000, xp: 10800, peso: 0.8, kgBase: 58000 },
  { nome: '👺 Namazu (Bagre dos Terremotos)', val: 11000000, xp: 12500, peso: 0.7, kgBase: 75000 },
  { nome: '🧜‍♀️ Ningyo Imortal', val: 13500000, xp: 14500, peso: 0.62, kgBase: 88000 },
  { nome: '🐟 Bradán Feasa (Salmão da Sabedoria)', val: 16500000, xp: 17000, peso: 0.55, kgBase: 95000 },
  { nome: '🏯 Shachihoko Dourado', val: 20000000, xp: 20000, peso: 0.48, kgBase: 115000 },
  { nome: '🐍 Abaia das Profundezas', val: 25000000, xp: 24000, peso: 0.42, kgBase: 140000 },
  { nome: '🐢 Aspidochelone (Ilha Viva)', val: 32000000, xp: 29000, peso: 0.36, kgBase: 220000 },
  { nome: '🐋 Ika-Roa Maori', val: 40000000, xp: 35000, peso: 0.30, kgBase: 280000 },
  { nome: '🐉 Gurangatch Aborígene', val: 50000000, xp: 42000, peso: 0.25, kgBase: 340000 },
  { nome: '🦈 Isonade (Tubarão-Gancho)', val: 62000000, xp: 50000, peso: 0.21, kgBase: 410000 },
  { nome: '🔱 Matsya Avatar Primordial', val: 78000000, xp: 60000, peso: 0.17, kgBase: 500000 },
  { nome: '🐙 Akkorokamui Carmesim', val: 95000000, xp: 72000, peso: 0.14, kgBase: 620000 },
  { nome: '🐲 Shen (Dragão das Miragens)', val: 120000000, xp: 86000, peso: 0.11, kgBase: 760000 },
  { nome: '🐟 Maccha Colossal', val: 150000000, xp: 105000, peso: 0.09, kgBase: 920000 },
  { nome: '🐉 Peixe-Dragão Imperial (MÍTICO)', val: 200000000, xp: 130000, peso: 0.07, kgBase: 1200000 },
  { nome: '🌌 Kun: Leviatã dos Céus (CÓSMICO)', val: 300000000, xp: 180000, peso: 0.05, kgBase: 1800000 }
];

const EVENTOS_PESCA = [
  { nome: '☀️ Céu Calmo', multVal: 1.0, multRar: 1.0, multPeso: 1.0 },
  { nome: '🌊 Maré Alta', multVal: 1.3, multRar: 1.2, multPeso: 1.4 },
  { nome: '✨ Cardume Dourado', multVal: 1.7, multRar: 1.3, multPeso: 1.15 },
  { nome: '🩸 Chuva de Sangue', multVal: 1.5, multRar: 1.6, multPeso: 1.3 },
  { nome: '🌑 Eclipse Abissal', multVal: 2.0, multRar: 2.0, multPeso: 1.7 }
];

function getMundoPesca() {
  const totalMinMundo = Math.floor(Date.now() / 5000);
  const hora = Math.floor((totalMinMundo / 60) % 24);
  const min = totalMinMundo % 60;
  const horaStr = String(hora).padStart(2, '0') + ':' + String(min).padStart(2, '0');
  let periodo = '☀️ Dia (+10% peso)', bPeso = 1.1, bRar = 1.0;
  if (hora >= 0 && hora < 5) { periodo = '🌑 Madrugada Carmesim (+45% raros)'; bPeso = 1.25; bRar = 1.45; }
  else if (hora >= 17 && hora < 20) { periodo = '🌅 Crepúsculo (+20% sorte)'; bPeso = 1.15; bRar = 1.20; }
  else if (hora >= 20) { periodo = '🌙 Noite Sombria (+15% raros)'; bPeso = 1.15; bRar = 1.15; }
  const cicloEv = Math.floor(Date.now() / (12 * 60000));
  const ev = EVENTOS_PESCA[cicloEv % EVENTOS_PESCA.length];
  return { horaStr, periodo, bPeso, bRar, evento: ev };
}

function sortearAreaEvento(bonusSonar = false) {
  const r = Math.random() * 100;
  let acc = 0;
  const lista = bonusSonar ? [...AREAS_PESCA].reverse() : AREAS_PESCA;
  for (const a of lista) {
    acc += a.chance;
    if (r <= acc) return a;
  }
  return AREAS_PESCA[0];
}

function fmtPesoPesca(kg) {
  if (kg >= 1000) return (kg / 1000).toFixed(2).replace('.', ',') + ' toneladas';
  return kg.toFixed(1).replace('.', ',') + ' kg';
}

module.exports = { AREAS_PESCA, PEIXES_COMPLETOS, getMundoPesca, sortearAreaEvento, fmtPesoPesca };
