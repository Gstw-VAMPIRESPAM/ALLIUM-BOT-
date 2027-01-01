const ZONAS_PROFUNDIDADE = [
  { id: 'igarape', nome: 'Igarapé Mágico ✨', minM: 1, maxM: 50, multPeso: 1.0, multVal: 1.0, tierIdeal: 1 },
  { id: 'epipelagica', nome: 'Zona Epipelágica (Luz Solar) ☀️', minM: 51, maxM: 200, multPeso: 1.15, multVal: 1.1, tierIdeal: 1 },
  { id: 'mesopelagica', nome: 'Zona Mesopelágica (Crepúsculo) 🌅', minM: 201, maxM: 1000, multPeso: 1.4, multVal: 1.35, tierIdeal: 2 },
  { id: 'batipelagica', nome: 'Zona Batipelágica (Meia-Noite) 🌑', minM: 1001, maxM: 4000, multPeso: 1.9, multVal: 1.8, tierIdeal: 3 },
  { id: 'abissopelagica', nome: 'Zona Abissopelágica (O Abismo) 🌊', minM: 4001, maxM: 6000, multPeso: 2.7, multVal: 2.5, tierIdeal: 5 },
  { id: 'hadal', nome: 'Zona Hadal (Fossa das Marianas) 🕳️', minM: 6001, maxM: 11000, multPeso: 3.8, multVal: 3.5, tierIdeal: 6 },
  { id: 'bermudas', nome: 'Triângulo das Bermudas 🔺', minM: 11001, maxM: 15000, multPeso: 5.5, multVal: 5.0, tierIdeal: 8 },
  { id: 'cosmico', nome: 'Mar Cósmico Astral 🌌', minM: 15001, maxM: 25000, multPeso: 8.0, multVal: 7.5, tierIdeal: 9 }
];

const PEIXES_COMPLETOS = [
  // Tier 1: Simplório
  { nome: '🐟 Sardinha das Trevas', rar: '⚪ Simplório', tier: 1, val: 800, xp: 25, peso: 28, kgBase: 3 },
  { nome: '🦀 Caranguejo de Osso', rar: '⚪ Simplório', tier: 1, val: 1400, xp: 35, peso: 25, kgBase: 6 },
  { nome: '🐠 Carpa Carmesim', rar: '⚪ Simplório', tier: 1, val: 2200, xp: 45, peso: 23, kgBase: 14 },
  { nome: '🐟 Tambaqui Dourado', rar: '⚪ Simplório', tier: 1, val: 3200, xp: 60, peso: 21, kgBase: 28 },
  { nome: '🐟 Piranha-Preta Voraz', rar: '⚪ Simplório', tier: 1, val: 4200, xp: 75, peso: 20, kgBase: 12 },
  { nome: '🪱 Candiru-Açu', rar: '⚪ Simplório', tier: 1, val: 5200, xp: 85, peso: 19, kgBase: 15 },
  { nome: '🦑 Lula Espectral', rar: '⚪ Simplório', tier: 1, val: 6500, xp: 100, peso: 18, kgBase: 35 },
  { nome: '🐡 Baiacu Venenoso', rar: '⚪ Simplório', tier: 1, val: 8000, xp: 115, peso: 17, kgBase: 55 },
  { nome: '🐟 Dourado Real', rar: '⚪ Simplório', tier: 1, val: 10000, xp: 130, peso: 16, kgBase: 42 },
  { nome: '🐟 Surubim Pintado', rar: '⚪ Simplório', tier: 1, val: 12000, xp: 150, peso: 15, kgBase: 85 },
  { nome: '🐟 Barramundi Gigante', rar: '⚪ Simplório', tier: 1, val: 14500, xp: 170, peso: 14, kgBase: 70 },
  { nome: '🧛 Payara (Peixe-Vampiro)', rar: '⚪ Simplório', tier: 1, val: 17500, xp: 195, peso: 13, kgBase: 48 },
  { nome: '🐍 Peixe-Cobra (Snakehead)', rar: '⚪ Simplório', tier: 1, val: 21000, xp: 220, peso: 12, kgBase: 52 },
  { nome: '⚡ Peixe-Elétrico', rar: '⚪ Simplório', tier: 1, val: 25000, xp: 250, peso: 11.5, kgBase: 95 },
  // Tier 2: Incomum
  { nome: '🐍 Enguia Elétrica Abissal', rar: '🔵 Incomum', tier: 2, val: 32000, xp: 290, peso: 10.5, kgBase: 140 },
  { nome: '🐂 Peixe-Boi Amazônico', rar: '🔵 Incomum', tier: 2, val: 40000, xp: 340, peso: 10, kgBase: 520 },
  { nome: '🐊 Crocodilo de Obsidiana', rar: '🔵 Incomum', tier: 2, val: 48000, xp: 390, peso: 9.5, kgBase: 560 },
  { nome: '🐟 Pirarucu (Arapaima)', rar: '🔵 Incomum', tier: 2, val: 58000, xp: 450, peso: 9, kgBase: 240 },
  { nome: '🐟 Piraíba Colossal', rar: '🔵 Incomum', tier: 2, val: 70000, xp: 520, peso: 8.5, kgBase: 310 },
  { nome: '🐯 Peixe-Tigre-Golias', rar: '🔵 Incomum', tier: 2, val: 85000, xp: 600, peso: 8, kgBase: 110 },
  { nome: '🐊 Gar-Aligátor', rar: '🔵 Incomum', tier: 2, val: 105000, xp: 690, peso: 7.5, kgBase: 190 },
  { nome: '🐋 Bagre-Europeu (Wels)', rar: '🔵 Incomum', tier: 2, val: 125000, xp: 790, peso: 7, kgBase: 290 },
  { nome: '🛸 Arraia-Gigante-de-Água-Doce', rar: '🔵 Incomum', tier: 2, val: 150000, xp: 900, peso: 6.5, kgBase: 600 },
  { nome: '👹 Goonch Devorador', rar: '🔵 Incomum', tier: 2, val: 180000, xp: 1050, peso: 6, kgBase: 260 },
  { nome: '🐟 Peixe-Gato-Vundu', rar: '🔵 Incomum', tier: 2, val: 215000, xp: 1200, peso: 5.5, kgBase: 180 },
  { nome: '🦕 Esturjão-Branco Ancestral', rar: '🔵 Incomum', tier: 2, val: 260000, xp: 1400, peso: 5, kgBase: 820 },
  { nome: '🌕 Peixe-Lua Oceânico', rar: '🔵 Incomum', tier: 2, val: 310000, xp: 1650, peso: 4.6, kgBase: 2100 },
  { nome: '🦈 Tubarão Fantasma', rar: '🔵 Incomum', tier: 2, val: 370000, xp: 1900, peso: 4.2, kgBase: 2800 },
  // Tier 3: Raro
  { nome: '🦴 Dunkleosteus Blindado', rar: '🟣 Raro', tier: 3, val: 450000, xp: 2200, peso: 3.8, kgBase: 4200 },
  { nome: '🐋 Baleia Esqueleto', rar: '🟣 Raro', tier: 3, val: 540000, xp: 2550, peso: 3.5, kgBase: 6500 },
  { nome: '🐙 Kraken Jovem', rar: '🟣 Raro', tier: 3, val: 650000, xp: 2950, peso: 3.2, kgBase: 11000 },
  { nome: '🧜‍♂️ Tritão Amaldiçoado', rar: '🟣 Raro', tier: 3, val: 780000, xp: 3400, peso: 2.9, kgBase: 15000 },
  { nome: '🐎 Kelpie das Águas Negras', rar: '🟣 Raro', tier: 3, val: 920000, xp: 3900, peso: 2.7, kgBase: 18000 },
  { nome: '🐴 Each-Uisge', rar: '🟣 Raro', tier: 3, val: 1100000, xp: 4500, peso: 2.5, kgBase: 21000 },
  { nome: '🦄 Hipocampo (Hippocampus)', rar: '🟣 Raro', tier: 3, val: 1300000, xp: 5100, peso: 2.3, kgBase: 24000 },
  { nome: '🐎 Nykur Nórdico', rar: '🟣 Raro', tier: 3, val: 1500000, xp: 5800, peso: 2.1, kgBase: 27000 },
  { nome: '🌊 Ceffyl Dŵr', rar: '🟣 Raro', tier: 3, val: 1750000, xp: 6500, peso: 1.95, kgBase: 30000 },
  { nome: '🔥 Morvarc\'h Abissal', rar: '🟣 Raro', tier: 3, val: 2050000, xp: 7300, peso: 1.8, kgBase: 34000 },
  { nome: '💀 Nuckelavee', rar: '🟣 Raro', tier: 3, val: 2400000, xp: 8200, peso: 1.65, kgBase: 39000 },
  { nome: '👻 Nuggle & Tangie', rar: '🟣 Raro', tier: 3, val: 2800000, xp: 9200, peso: 1.5, kgBase: 44000 },
  { nome: '🐴 Bäckahäst & Cabbyl-Ushtey', rar: '🟣 Raro', tier: 3, val: 3250000, xp: 10300, peso: 1.38, kgBase: 50000 },
  { nome: '⚡ Enbarr Lendário', rar: '🟣 Raro', tier: 3, val: 3800000, xp: 11600, peso: 1.26, kgBase: 58000 },
  { nome: '👺 Namazu (Bagre dos Terremotos)', rar: '🟣 Raro', tier: 3, val: 4400000, xp: 13000, peso: 1.15, kgBase: 75000 },
  { nome: '🧜‍♀️ Ningyo Imortal', rar: '🟣 Raro', tier: 3, val: 5100000, xp: 14600, peso: 1.05, kgBase: 88000 },
  { nome: '🐟 Bradán Feasa (Salmão da Sabedoria)', rar: '🟣 Raro', tier: 3, val: 5900000, xp: 16500, peso: 0.95, kgBase: 95000 },
  // Tier 4: Épico
  { nome: '🏯 Shachihoko Dourado', rar: '🟡 Épico', tier: 4, val: 6800000, xp: 19000, peso: 0.85, kgBase: 115000 },
  { nome: '🐍 Abaia das Profundezas', rar: '🟡 Épico', tier: 4, val: 7900000, xp: 22000, peso: 0.78, kgBase: 140000 },
  { nome: '🐊 Liopleurodon Jurássico', rar: '🟡 Épico', tier: 4, val: 9200000, xp: 25500, peso: 0.72, kgBase: 175000 },
  { nome: '🐢 Aspidochelone (Ilha Viva)', rar: '🟡 Épico', tier: 4, val: 10800000, xp: 29500, peso: 0.66, kgBase: 220000 },
  { nome: '🐋 Ika-Roa Maori', rar: '🟡 Épico', tier: 4, val: 12600000, xp: 34000, peso: 0.60, kgBase: 280000 },
  { nome: '🐉 Gurangatch Aborígene', rar: '🟡 Épico', tier: 4, val: 14800000, xp: 39000, peso: 0.54, kgBase: 340000 },
  { nome: '🦈 Isonade (Tubarão-Gancho)', rar: '🟡 Épico', tier: 4, val: 17500000, xp: 45000, peso: 0.48, kgBase: 410000 },
  { nome: '🐋 Livyatan Melvillei', rar: '🟡 Épico', tier: 4, val: 20500000, xp: 52000, peso: 0.43, kgBase: 480000 },
  // Tier 5: Lendário
  { nome: '🐋 Moby Dick (A Baleia Branca)', rar: '🔴 Lendário', tier: 5, val: 24500000, xp: 60000, peso: 0.38, kgBase: 620000 },
  { nome: '🦈 Megalodon Ancestral', rar: '🔴 Lendário', tier: 5, val: 29500000, xp: 70000, peso: 0.34, kgBase: 780000 },
  { nome: '🦖 Mosassauro Primordial', rar: '🔴 Lendário', tier: 5, val: 35500000, xp: 82000, peso: 0.30, kgBase: 950000 },
  { nome: '🌿 Biollante Abissal', rar: '🔴 Lendário', tier: 5, val: 42500000, xp: 96000, peso: 0.26, kgBase: 1250000 },
  { nome: '🦖☢️ Godzilla: Rei dos Monstros', rar: '🔴 Lendário', tier: 5, val: 52000000, xp: 115000, peso: 0.22, kgBase: 1650000 },
  // Tier 6: Mitológico
  { nome: '🔱 Matsya Avatar Primordial', rar: '🐉 Mitológico', tier: 6, val: 64000000, xp: 138000, peso: 0.19, kgBase: 2100000 },
  { nome: '🐙 Akkorokamui Carmesim', rar: '🐉 Mitológico', tier: 6, val: 78000000, xp: 165000, peso: 0.16, kgBase: 2600000 },
  { nome: '🐲 Shen (Dragão das Miragens)', rar: '🐉 Mitológico', tier: 6, val: 95000000, xp: 195000, peso: 0.14, kgBase: 3200000 },
  { nome: '🐟 Maccha Colossal', rar: '🐉 Mitológico', tier: 6, val: 115000000, xp: 230000, peso: 0.12, kgBase: 3900000 },
  { nome: '🐉 Peixe-Dragão Imperial', rar: '🐉 Mitológico', tier: 6, val: 140000000, xp: 270000, peso: 0.10, kgBase: 4800000 },
  { nome: '🌌 Kun: Leviatã dos Céus', rar: '🐉 Mitológico', tier: 6, val: 170000000, xp: 320000, peso: 0.085, kgBase: 6000000 },
  // Tier 7: Divindade
  { nome: '🔱 Poseidon Soberano Abissal', rar: '🔱 Divindade', tier: 7, val: 210000000, xp: 390000, peso: 0.07, kgBase: 7500000 },
  { nome: '👁️ Olho Onisciente do Abismo', rar: '🔱 Divindade', tier: 7, val: 260000000, xp: 470000, peso: 0.058, kgBase: 9200000 },
  // Tier 8: Lovecraftiano
  { nome: '🐸 Pai Dagon das Profundezas', rar: '🐙 Lovecraftiano', tier: 8, val: 320000000, xp: 560000, peso: 0.048, kgBase: 11500000 },
  { nome: '🐍 Mãe Hydra de Y\'ha-nthlei', rar: '🐙 Lovecraftiano', tier: 8, val: 390000000, xp: 670000, peso: 0.040, kgBase: 14500000 },
  { nome: '🫧 Shoggoth Primordial', rar: '🐙 Lovecraftiano', tier: 8, val: 480000000, xp: 800000, peso: 0.033, kgBase: 18000000 },
  { nome: '🐙👑 Cthulhu: Terror de R\'lyeh', rar: '🐙 Lovecraftiano', tier: 8, val: 600000000, xp: 960000, peso: 0.026, kgBase: 24000000 },
  { nome: '🌌 Baleia Estelar de Andrômeda', rar: '🐙 Lovecraftiano', tier: 8, val: 750000000, xp: 1150000, peso: 0.020, kgBase: 32000000 },
  // Tier 9: Ser Profano
  { nome: '🐍💀 Titanoboa: Serpente Profana', rar: '💀 Ser Profano', tier: 9, val: 950000000, xp: 1450000, peso: 0.015, kgBase: 45000000 },
  { nome: '🌌💀 Azathoth: Caos Nuclear Submerso', rar: '💀 Ser Profano', tier: 9, val: 1250000000, xp: 1900000, peso: 0.010, kgBase: 65000000 }
];

const EVENTOS_PESCA = [
  { nome: '☀️ Céu Calmo', multVal: 1.0, multRar: 1.0, multPeso: 1.0 },
  { nome: '🌊 Maré Alta', multVal: 1.25, multRar: 1.2, multPeso: 1.35 },
  { nome: '✨ Cardume Dourado', multVal: 1.6, multRar: 1.3, multPeso: 1.15 },
  { nome: '🩸 Chuva de Sangue', multVal: 1.45, multRar: 1.55, multPeso: 1.25 },
  { nome: '🌑 Eclipse Abissal', multVal: 1.85, multRar: 1.9, multPeso: 1.6 }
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

function calcularProfundidade(varaObj, gear) {
  let maxAlcance = varaObj.maxProf || 150;
  if (gear.linha) maxAlcance += 800;
  if (gear.chumbo) maxAlcance += 2200;
  if (gear.carretel) maxAlcance += 1800;
  if (gear.sonar) maxAlcance += 6500;
  // Rolagem curva para dar aleatoriedade real entre superfície e fundo máximo
  const fator = Math.pow(Math.random(), 0.75);
  const metros = Math.max(1, Math.round(maxAlcance * fator));
  const zona = ZONAS_PROFUNDIDADE.find(z => metros >= z.minM && metros <= z.maxM) || ZONAS_PROFUNDIDADE[ZONAS_PROFUNDIDADE.length - 1];
  return { metros, zona, maxAlcance };
}

function fmtPesoPesca(kg) {
  if (kg >= 1000) return (kg / 1000).toFixed(2).replace('.', ',') + ' toneladas';
  return kg.toFixed(1).replace('.', ',') + ' kg';
}

module.exports = { ZONAS_PROFUNDIDADE, PEIXES_COMPLETOS, getMundoPesca, calcularProfundidade, fmtPesoPesca };
