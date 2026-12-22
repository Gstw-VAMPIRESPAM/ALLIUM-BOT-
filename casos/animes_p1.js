const ANIMES_P1 = {
  '1': {
    titulo: '🍥 NARUTO / SHIPPUDEN',
    alias: ['naruto', '1'],
    habs: {
      N1: { nome: 'Rasengan 🌀', custo: 50000, mana: 20, dano: 180, tipo: 'ataque', desc: 'Esfera espiral de chakra.' },
      N2: { nome: 'Chidori ⚡', custo: 150000, mana: 25, dano: 240, tipo: 'ataque', desc: 'Corte relâmpago veloz.' },
      N3: { nome: 'Katon: Gokakyu 🔥', custo: 450000, mana: 30, dano: 310, tipo: 'ataque', desc: 'Bola de fogo gigante Uchiha.' },
      N4: { nome: 'Shinra Tensei 🌌', custo: 2500000, mana: 45, dano: 460, tipo: 'ataque', desc: 'Repulsão gravitacional de Pain.' },
      N5: { nome: 'Amaterasu 🔥🖤', custo: 15000000, mana: 55, dano: 600, tipo: 'ataque', desc: 'Chamas negras inextinguíveis.' },
      N6: { nome: 'Flecha de Indra 🏹⚡', custo: 120000000, mana: 80, dano: 860, tipo: 'ataque', desc: 'Descarga suprema do Susanoo.' }
    }
  },
  '2': {
    titulo: '🐉 DRAGON BALL Z / SUPER',
    alias: ['dbz', 'dragonball', '2'],
    habs: {
      D1: { nome: 'Masenko 🟡', custo: 60000, mana: 20, dano: 190, tipo: 'ataque', desc: 'Disparo rápido de Ki.' },
      D2: { nome: 'Galick Ho 🟣', custo: 200000, mana: 28, dano: 270, tipo: 'ataque', desc: 'Raio galáctico de Vegeta.' },
      D3: { nome: 'Kamehameha 🔵', custo: 600000, mana: 35, dano: 360, tipo: 'ataque', desc: 'Onda de choque clássica.' },
      D4: { nome: 'Final Flash ⚡🟡', custo: 5000000, mana: 50, dano: 530, tipo: 'ataque', desc: 'Explosão dourada massiva.' },
      D5: { nome: 'Genki Dama 🌍✨', custo: 40000000, mana: 70, dano: 760, tipo: 'ataque', desc: 'Esfera de energia planetária.' },
      D6: { nome: 'Hakai (Destruição) 🟣💀', custo: 350000000, mana: 85, dano: 930, tipo: 'ataque', desc: 'Energia dos Deuses da Destruição.' }
    }
  },
  '3': {
    titulo: '⛩️ JUJUTSU KAISEN',
    alias: ['jjk', 'jujutsu', '3'],
    habs: {
      J1: { nome: 'Punho Divergente 👊🔵', custo: 70000, mana: 20, dano: 200, tipo: 'ataque', desc: 'Impacto duplo amaldiçoado.' },
      J2: { nome: 'Kokisen (Fulgor Negro) ⚡🖤', custo: 800000, mana: 35, dano: 390, tipo: 'ataque', desc: 'Distorção espacial crítica.' },
      J3: { nome: 'Energia Reversa ✨', custo: 1500000, mana: 35, cura: 480, tipo: 'cura', desc: 'Cura +480 HP na hora.' },
      J4: { nome: 'Desmantelar & Clivar 🔪🩸', custo: 12000000, mana: 50, dano: 570, tipo: 'ataque', desc: 'Cortes invisíveis de Sukuna.' },
      J5: { nome: 'Vazio Roxo: Murasaki 🟣🌌', custo: 180000000, mana: 75, dano: 840, tipo: 'ataque', desc: 'Massa imaginária de Gojo.' },
      J6: { nome: 'Santuário Malevolente ⛩️💀', custo: 1500000000, mana: 90, dano: 980, tipo: 'ataque', efeito: 'stun', desc: '980 dano + paralisa 3 min!' }
    }
  },
  '4': {
    titulo: '🔥 KIMETSU NO YAIBA',
    alias: ['kimetsu', 'demonslayer', '4'],
    habs: {
      K1: { nome: 'Água: 1ª Forma 🌊', custo: 55000, mana: 20, dano: 185, tipo: 'ataque', desc: 'Corte d’Água Superficial.' },
      K2: { nome: 'Trovão: Hekireki Issen ⚡', custo: 220000, mana: 25, dano: 280, tipo: 'ataque', desc: 'Velocidade divina de Zenitsu.' },
      K3: { nome: 'Chama: Purgatório 🔥', custo: 1800000, mana: 42, dano: 440, tipo: 'ataque', desc: '9ª Forma de Rengoku.' },
      K4: { nome: 'Sopro Vital Nezuko 🌸✨', custo: 2500000, mana: 45, cura: 680, tipo: 'cura', desc: 'Restaura +680 HP.' },
      K5: { nome: 'Hinokami Kagura ☀️🔥', custo: 25000000, mana: 60, dano: 650, tipo: 'ataque', desc: 'Dança do Deus do Fogo.' },
      K6: { nome: 'Lua: 16ª Forma 🌙⚔️', custo: 200000000, mana: 80, dano: 890, tipo: 'ataque', desc: 'Tempestade lunar de Kokushibo.' }
    }
  },
  '5': {
    titulo: '🏴‍☠️ ONE PIECE',
    alias: ['onepiece', 'op', '5'],
    habs: {
      O1: { nome: 'Jet Pistol (Gear 2) 👊💨', custo: 60000, mana: 20, dano: 190, tipo: 'ataque', desc: 'Soco supersônico.' },
      O2: { nome: 'Diable Jambe 🔥🦵', custo: 300000, mana: 30, dano: 310, tipo: 'ataque', desc: 'Chute flamejante de Sanji.' },
      O3: { nome: 'Santoryu: Onigiri ⚔️👹', custo: 1400000, mana: 40, dano: 420, tipo: 'ataque', desc: 'Corte de 3 espadas de Zoro.' },
      O4: { nome: 'Red Roc (Haki) 🔥✊', custo: 18000000, mana: 55, dano: 610, tipo: 'ataque', desc: 'Punho gigante em chamas.' },
      O5: { nome: 'Kamusari (Shanks) 👑⚡', custo: 95000000, mana: 72, dano: 800, tipo: 'ataque', desc: 'Corte de Haki do Rei.' },
      O6: { nome: 'Bajrang Gun (Gear 5) 🦍⚡', custo: 900000000, mana: 88, dano: 960, tipo: 'ataque', desc: 'Punho colossal do Deus Nika.' }
    }
  },
  '6': {
    titulo: '🌙 BLEACH',
    alias: ['bleach', '6'],
    habs: {
      B1: { nome: 'Getsuga Tenshou 🌙🔵', custo: 65000, mana: 20, dano: 195, tipo: 'ataque', desc: 'Lâmina lunar de Reiatsu.' },
      B2: { nome: 'Cero Oscuras 🟢⚫', custo: 450000, mana: 32, dano: 340, tipo: 'ataque', desc: 'Disparo negro de Ulquiorra.' },
      B3: { nome: 'Senbonzakura 🌸⚔️', custo: 3500000, mana: 48, dano: 500, tipo: 'ataque', desc: 'Milhões de lâminas de cerejeira.' },
      B4: { nome: 'Gran Rey Cero 🔴💥', custo: 22000000, mana: 58, dano: 630, tipo: 'ataque', desc: 'Cero que distorce o espaço.' },
      B5: { nome: 'Zanka no Tachi 🔥☀️', custo: 140000000, mana: 75, dano: 850, tipo: 'ataque', desc: 'Bankai solar de Yamamoto.' },
      B6: { nome: 'Mugetsu (Final) ⚫🌌', custo: 1100000000, mana: 90, dano: 975, tipo: 'ataque', desc: 'Corte abissal definitivo.' }
    }
  }
};

module.exports = { ANIMES_P1 };
