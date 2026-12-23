const HXH_HABS = {
  H1:  { nome: 'Jajanken: Pedra (Gon) ✊💥', custo: 55000, mana: 18, dano: 185, tipo: 'ataque', desc: 'Soco carregado de Reforço.' },
  H2:  { nome: 'Palma Relâmpago (Killua) ⚡🖐️', custo: 150000, mana: 22, dano: 240, tipo: 'ataque', desc: 'Descarga elétrica à queima-roupa.' },
  H3:  { nome: 'Bungee Gum: Estilingue (Hisoka) 🩷🍬', custo: 380000, mana: 28, dano: 310, tipo: 'ataque', desc: 'Propriedades de borracha e chiclete.' },
  H4:  { nome: 'Corrente da Cura (Kurapika) ⛓️💚', custo: 1100000, mana: 35, cura: 530, tipo: 'cura', desc: 'Holy Chain restaura +530 HP.' },
  H5:  { nome: 'Ripper Cyclotron (Phinks) 💪🌀', custo: 3000000, mana: 42, dano: 465, tipo: 'ataque', desc: 'Soco giratório multiplicado.' },
  H6:  { nome: 'Rising Sun: Sol em Miniatura (Feitan) ☀️🔥', custo: 9000000, mana: 50, dano: 555, tipo: 'ataque', desc: 'Pain Packer incinera a área.' },
  H7:  { nome: 'Big Bang Impact (Uvogin) 💥👊', custo: 24000000, mana: 56, dano: 635, tipo: 'ataque', desc: 'Soco com poder de míssil.' },
  H8:  { nome: 'Corrente Aprisionadora (Kurapika) ⛓️🔴', custo: 60000000, mana: 64, dano: 715, tipo: 'ataque', efeito: 'stun', desc: '715 dano + força Zetsu (paralisa 3 min)!' },
  H9:  { nome: 'Kanmuru: Velocidade Divina (Killua) ⚡🤍', custo: 150000000, mana: 72, dano: 795, tipo: 'ataque', desc: 'Combo elétrico instantâneo.' },
  H10: { nome: 'Bandit Secret: Peixe Interno (Chrollo) 📖🐟', custo: 360000000, mana: 78, dano: 860, tipo: 'ataque', desc: 'Habilidade roubada letal.' },
  H11: { nome: 'Gon Adulto: Jajanken Final 🖤✊', custo: 850000000, mana: 85, dano: 915, tipo: 'ataque', desc: 'Todo o potencial liberado.' },
  H12: { nome: 'Hyakushiki Kannon: 99ª Mão (Netero) 🙏✨', custo: 1900000000, mana: 90, dano: 960, tipo: 'ataque', desc: 'Mil golpes na velocidade do som.' },
  H13: { nome: 'Zero Hand (Isaac Netero) ☀️💀', custo: 3400000000, mana: 95, dano: 992, tipo: 'ataque', desc: 'Disparo total de toda a aura do Presidente.' },
  H14: { nome: 'Rage Blast (Rei Meruem) 👑🟣', custo: 4600000000, mana: 96, dano: 998, tipo: 'ataque', desc: 'Explosão de aura pós-Rosa.' }
};

const JOJO_HABS = {
  G1:  { nome: 'Sunlight Yellow Overdrive (Jonathan) ☀️👊', custo: 55000, mana: 18, dano: 185, tipo: 'ataque', desc: 'Sequência de Hamon solar.' },
  G2:  { nome: 'Emerald Splash (Kakyoin) 💎🟢', custo: 160000, mana: 24, dano: 245, tipo: 'ataque', desc: 'Chuva de esmeraldas cortantes.' },
  G3:  { nome: 'Ora Ora Rush (Star Platinum) 👊🟣', custo: 420000, mana: 30, dano: 320, tipo: 'ataque', desc: 'Rajada sônica de socos.' },
  G4:  { nome: 'Crazy Diamond: Restaurar (Josuke) 💎💖', custo: 1200000, mana: 36, cura: 560, tipo: 'cura', desc: 'Restaura o corpo em +560 HP.' },
  G5:  { nome: 'Sticky Fingers: Ari Ari (Bucciarati) 🤐💙', custo: 3400000, mana: 42, dano: 475, tipo: 'ataque', desc: 'Desmonta o alvo com zíperes.' },
  G6:  { nome: 'Magician Red: Crossfire Hurricane 🔥🦅', custo: 9500000, mana: 50, dano: 560, tipo: 'ataque', desc: 'Ankh de fogo abrasador.' },
  G7:  { nome: 'Killer Queen: Bites the Dust 💣🐱', custo: 26000000, mana: 58, dano: 645, tipo: 'ataque', desc: 'Bomba temporal inevitável.' },
  G8:  { nome: 'King Crimson: Apagar o Tempo ⏳🔴', custo: 70000000, mana: 66, dano: 735, tipo: 'ataque', desc: 'Golpe fatal fora do tempo.' },
  G9:  { nome: 'Made in Heaven: Aceleração (Pucci) 🐎⚡', custo: 180000000, mana: 74, dano: 825, tipo: 'ataque', desc: 'Cortes em velocidade infinita.' },
  G10: { nome: 'Tusk Act 4: Rotação Infinita (Johnny) 🌀💖', custo: 450000000, mana: 80, dano: 890, tipo: 'ataque', desc: 'Perfura barreiras dimensionais.' },
  G11: { nome: 'Za Warudo: Rolo Compressor (DIO) ⏱️🟡', custo: 1100000000, mana: 88, dano: 945, tipo: 'ataque', efeito: 'stun', desc: '945 dano + tempo parado 3 min!' },
  G12: { nome: 'Soft & Wet: Go Beyond 🫧✨', custo: 2200000000, mana: 92, dano: 975, tipo: 'ataque', desc: 'Bolha invisível que transcende a lógica.' },
  G13: { nome: 'Wonder of U: Calamidade 🎩🖤', custo: 3400000000, mana: 94, dano: 990, tipo: 'ataque', desc: 'O fluxo da calamidade atinge o inimigo.' },
  G14: { nome: 'Gold Experience Requiem (Giorno) 🐞👑', custo: 5000000000, mana: 96, dano: 999, tipo: 'ataque', desc: 'Retorno ao Zero: verdade inalcançável.' }
};

module.exports = { HXH_HABS, JOJO_HABS };
