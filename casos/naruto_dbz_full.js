const NARUTO_HABS = {
  N1:  { nome: 'Rasengan 🌀', custo: 50000, mana: 18, dano: 175, tipo: 'ataque', desc: 'Esfera de chakra concentrado.' },
  N2:  { nome: 'Chidori ⚡', custo: 120000, mana: 22, dano: 225, tipo: 'ataque', desc: 'Corte relâmpago de Kakashi/Sasuke.' },
  N3:  { nome: 'Katon: Gokakyu 🔥', custo: 250000, mana: 26, dano: 275, tipo: 'ataque', desc: 'Grande bola de fogo Uchiha.' },
  N4:  { nome: 'Punho Gentil: 64 Palmas ☯️', custo: 500000, mana: 30, dano: 330, tipo: 'ataque', desc: 'Bloqueia os pontos de chakra.' },
  N5:  { nome: 'Ninjutsu Médico: Palma Mística 💚', custo: 900000, mana: 35, cura: 480, tipo: 'cura', desc: 'Restaura +480 HP.' },
  N6:  { nome: 'Kirin: Dragão Relâmpago 🐉⚡', custo: 2500000, mana: 40, dano: 450, tipo: 'ataque', desc: 'Raio natural guiado por Sasuke.' },
  N7:  { nome: 'Fuuton: Rasenshuriken 🌀💨', custo: 6000000, mana: 46, dano: 520, tipo: 'ataque', desc: 'Lâminas microscópicas de vento.' },
  N8:  { nome: 'Shinra Tensei (Pain) 🌌💥', custo: 15000000, mana: 52, dano: 590, tipo: 'ataque', desc: 'Repulsão gravitacional devastadora.' },
  N9:  { nome: 'Amaterasu (Itachi) 🔥🖤', custo: 30000000, mana: 58, dano: 650, tipo: 'ataque', desc: 'Chamas negras que nunca apagam.' },
  N10: { nome: 'Tsukuyomi Infinito 🌙👁️', custo: 65000000, mana: 64, dano: 710, tipo: 'ataque', efeito: 'stun', desc: '710 dano + genjutsu 3 min!' },
  N11: { nome: 'Chibaku Tensei (Devastação) 🌑🪨', custo: 130000000, mana: 70, dano: 780, tipo: 'ataque', desc: 'Sela o alvo em um meteoro.' },
  N12: { nome: 'Tengai Shinsei: Meteoro (Madara) ☄️', custo: 280000000, mana: 76, dano: 840, tipo: 'ataque', desc: 'Invoca dois meteoros colossais.' },
  N13: { nome: '8º Portão: Night Guy 🐉🔴', custo: 550000000, mana: 82, dano: 900, tipo: 'ataque', desc: 'Chute que dobra o espaço.' },
  N14: { nome: 'Flecha de Indra (Susanoo) 🏹⚡', custo: 1100000000, mana: 88, dano: 950, tipo: 'ataque', desc: 'Descarga elétrica máxima.' },
  N15: { nome: 'Rasenshuriken das Bijuu 🦊🔥', custo: 2200000000, mana: 92, dano: 980, tipo: 'ataque', desc: '9 esferas elementais simultâneas.' },
  N16: { nome: 'Modo Bárion: Impacto Final 🦊☢️', custo: 3800000000, mana: 96, dano: 996, tipo: 'ataque', desc: 'Fusão nuclear definitiva de Kurama.' }
};

const DBZ_HABS = {
  D1:  { nome: 'Masenko 🟡', custo: 50000, mana: 18, dano: 180, tipo: 'ataque', desc: 'Disparo rápido de Ki.' },
  D2:  { nome: 'Kienzan: Disco Destruidor 💿✨', custo: 140000, mana: 22, dano: 235, tipo: 'ataque', desc: 'Disco cortante de Kuririn.' },
  D3:  { nome: 'Makankosappo (Piccolo) 🌀🟣', custo: 300000, mana: 28, dano: 290, tipo: 'ataque', desc: 'Feixe perfurante espiral.' },
  D4:  { nome: 'Galick Ho (Vegeta) 🟣⚡', custo: 650000, mana: 32, dano: 350, tipo: 'ataque', desc: 'Raio galáctico concentrado.' },
  D5:  { nome: 'Regeneração Namekuseijin 💚✨', custo: 1100000, mana: 36, cura: 500, tipo: 'cura', desc: 'Restaura +500 HP.' },
  D6:  { nome: 'Kamehameha 🔵💥', custo: 2800000, mana: 42, dano: 460, tipo: 'ataque', desc: 'Onda de choque clássica de Goku.' },
  D7:  { nome: 'Big Bang Attack 🔵💣', custo: 7000000, mana: 48, dano: 530, tipo: 'ataque', desc: 'Esfera explosiva de Super Vegeta.' },
  D8:  { nome: 'Supernova (Freeza) ☀️🔴', custo: 18000000, mana: 54, dano: 610, tipo: 'ataque', desc: 'Estrela mortal destruidora de planetas.' },
  D9:  { nome: 'Final Flash ⚡🟡', custo: 40000000, mana: 60, dano: 680, tipo: 'ataque', desc: 'Disparo dourado máximo.' },
  D10: { nome: 'Kamehameha Pai e Filho 🔵✨', custo: 90000000, mana: 68, dano: 755, tipo: 'ataque', desc: 'Onda SSJ2 contra Cell.' },
  D11: { nome: 'Explosão Final (Majin Vegeta) 💥💛', custo: 190000000, mana: 74, dano: 820, tipo: 'ataque', desc: 'Sacrifício de energia total.' },
  D12: { nome: 'Genki Dama Universal 🌍✨', custo: 400000000, mana: 80, dano: 880, tipo: 'ataque', desc: 'Energia de todos os seres vivos.' },
  D13: { nome: 'Final Kamehameha (Vegito Blue) 🔵⚡', custo: 850000000, mana: 86, dano: 935, tipo: 'ataque', desc: 'Fusão dos dois golpes supremos.' },
  D14: { nome: 'Instinto Superior: Kamehameha 🤍🌌', custo: 1600000000, mana: 90, dano: 965, tipo: 'ataque', desc: 'Deslize divino com disparo à queima-roupa.' },
  D15: { nome: 'Hakai: Destruição Divina 🟣💀', custo: 2600000000, mana: 94, dano: 985, tipo: 'ataque', desc: 'Apaga a existência do alvo.' },
  D16: { nome: 'Ultra Ego: Esfera da Destruição 🟣🔥', custo: 4200000000, mana: 96, dano: 998, tipo: 'ataque', desc: 'Poder ilimitado de Vegeta.' }
};

module.exports = { NARUTO_HABS, DBZ_HABS };
