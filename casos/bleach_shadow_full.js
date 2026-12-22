const BLEACH_HABS = {
  B1:  { nome: 'Getsuga Tenshou 🌙🔵', custo: 55000, mana: 18, dano: 180, tipo: 'ataque', desc: 'Lâmina lunar de Reiatsu.' },
  B2:  { nome: 'Hadō #33: Sōkatsui 🔥🔵', custo: 160000, mana: 24, dano: 245, tipo: 'ataque', desc: 'Explosão de fogo azul Kidō.' },
  B3:  { nome: 'Cero Oscuras (Ulquiorra) 🟢⚫', custo: 400000, mana: 30, dano: 315, tipo: 'ataque', desc: 'Disparo negro de Espada.' },
  B4:  { nome: 'Kaidō: Cura Espiritual (Unohana) 💚✨', custo: 1100000, mana: 35, cura: 520, tipo: 'cura', desc: 'Restaura +520 HP.' },
  B5:  { nome: 'Senbonzakura Kageyoshi (Byakuya) 🌸⚔️', custo: 3500000, mana: 44, dano: 480, tipo: 'ataque', desc: 'Milhões de lâminas de cerejeira.' },
  B6:  { nome: 'Daiguren Hyōrinmaru (Tōshirō) ❄️🐉', custo: 10000000, mana: 50, dano: 560, tipo: 'ataque', desc: 'Dragão glacial de Bankai.' },
  B7:  { nome: 'Gran Rey Cero (Grimmjow) 🔴💥', custo: 28000000, mana: 58, dano: 650, tipo: 'ataque', desc: 'Cero que distorce o espaço.' },
  B8:  { nome: 'Lanza del Relámpago 🟢⚡', custo: 75000000, mana: 66, dano: 745, tipo: 'ataque', desc: 'Lança explosiva Segunda Etapa.' },
  B9:  { nome: 'Kyōka Suigetsu: Hipnose Total (Aizen) 🪞🖤', custo: 180000000, mana: 74, dano: 830, tipo: 'ataque', efeito: 'stun', desc: '830 dano + ilusão completa 3 min!' },
  B10: { nome: 'Kannonbiraki Benihime Aratame (Urahara) 🔴🧵', custo: 420000000, mana: 80, dano: 890, tipo: 'ataque', desc: 'Reestruturação em área.' },
  B11: { nome: 'Nozarashi: Corte Meteoro (Kenpachi) 🪓💥', custo: 950000000, mana: 86, dano: 940, tipo: 'ataque', desc: 'Força bruta capaz de partir meteoros.' },
  B12: { nome: 'Zanka no Tachi: Sol (Yamamoto) 🔥☀️', custo: 1900000000, mana: 90, dano: 970, tipo: 'ataque', desc: 'Chamas de 15 milhões de graus.' },
  B13: { nome: 'The Almighty (Yhwach) 👁️⚫', custo: 3000000000, mana: 94, dano: 988, tipo: 'ataque', desc: 'Reescreve o futuro do combate.' },
  B14: { nome: 'Mugetsu: Getsuga Final (Ichigo) ⚫🌌', custo: 4500000000, mana: 96, dano: 998, tipo: 'ataque', desc: 'Corte abissal definitivo.' }
};

const SHADOW_HABS = {
  E1:  { nome: 'Slime Blade Slash 🗡️🟣', custo: 60000, mana: 18, dano: 185, tipo: 'ataque', desc: 'Corte veloz com lâmina de slime.' },
  E2:  { nome: 'Shadow Step: Estocada Sombria 🌑⚡', custo: 200000, mana: 24, dano: 255, tipo: 'ataque', desc: 'Teleporte instantâneo nas sombras.' },
  E3:  { nome: 'Moonlight Mist (Beta & Alpha) 🌙💜', custo: 600000, mana: 30, dano: 340, tipo: 'ataque', desc: 'Rajada cortante das Sete Sombras.' },
  E4:  { nome: 'I Am Recovery Atomic 💜✨', custo: 1500000, mana: 38, cura: 620, tipo: 'cura', desc: 'Onda roxa curativa (+620 HP).' },
  E5:  { nome: 'Black Rose: Vórtice Dimensional 🌹⚫', custo: 6000000, mana: 46, dano: 515, tipo: 'ataque', desc: 'Colapso mágico da Ordem.' },
  E6:  { nome: 'John Smith: Fios de Aço Sombrio 🕸️🟣', custo: 20000000, mana: 54, dano: 615, tipo: 'ataque', desc: 'Corte invisível cirúrgico.' },
  E7:  { nome: 'Blood Queen: Carmesim Lunar (Elisabeth) 🩸🌕', custo: 55000000, mana: 62, dano: 715, tipo: 'ataque', desc: 'Explosão vampírica ancestral.' },
  E8:  { nome: 'I Am All-Range Atomic 🌌💥', custo: 150000000, mana: 70, dano: 810, tipo: 'ataque', desc: 'Explosão de mana em toda a área.' },
  E9:  { nome: 'Atomic Rain (Aurora) 🌧️💜', custo: 400000000, mana: 78, dano: 885, tipo: 'ataque', efeito: 'stun', desc: '885 dano + paralisia sombria 3 min!' },
  E10: { nome: 'I Am Atomic: Sword of Moonlight 🌙⚔️', custo: 950000000, mana: 84, dano: 935, tipo: 'ataque', desc: 'Feixe lunar atômico cortante.' },
  E11: { nome: 'I Am Atomic (Cid Kagenou) ☢️🟣', custo: 2200000000, mana: 92, dano: 980, tipo: 'ataque', desc: 'Aniquilação atômica absoluta.' },
  E12: { nome: 'I Am Atomic: Solar System Overdrive ☀️🌌', custo: 4800000000, mana: 96, dano: 999, tipo: 'ataque', desc: 'Explosão cósmica que ilumina o universo.' }
};

module.exports = { BLEACH_HABS, SHADOW_HABS };
