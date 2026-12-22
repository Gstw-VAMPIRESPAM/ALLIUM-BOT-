const CSM_HABS = {
  C1:  { nome: 'Corte Motosserra (Denji) 🪚🩸', custo: 55000, mana: 18, dano: 185, tipo: 'ataque', desc: 'Investida brutal com motosserras.' },
  C2:  { nome: 'Kon: Demônio Raposa (Aki) 🦊💥', custo: 180000, mana: 24, dano: 250, tipo: 'ataque', desc: 'Mordida gigante invocada.' },
  C3:  { nome: 'Martelo de Sangue (Power) 🔨🩸', custo: 480000, mana: 30, dano: 330, tipo: 'ataque', desc: 'Esmagamento sangrento.' },
  C4:  { nome: 'Beber Sangue: Regeneração 🩸💚', custo: 1100000, mana: 35, cura: 530, tipo: 'cura', desc: 'Puxa o cordão e cura +530 HP.' },
  C5:  { nome: 'Lança Explosiva (Reze) 💣🔥', custo: 3600000, mana: 44, dano: 485, tipo: 'ataque', desc: 'Detonação do Demônio Bomba.' },
  C6:  { nome: 'Corte Supersônico (Quanxi) ⚔️💨', custo: 11000000, mana: 52, dano: 575, tipo: 'ataque', desc: 'Velocidade híbrida letal.' },
  C7:  { nome: 'Bang! (Makima) 👉💥', custo: 32000000, mana: 60, dano: 670, tipo: 'ataque', desc: 'Disparo invisível que lança ao espaço.' },
  C8:  { nome: 'Contrato do Demônio Pistola 🔫💀', custo: 90000000, mana: 68, dano: 765, tipo: 'ataque', desc: 'Chuva de balas supersônicas.' },
  C9:  { nome: 'Herói do Inferno (Pochita) ⛓️🖤', custo: 250000000, mana: 76, dano: 850, tipo: 'ataque', desc: 'Forma verdadeira do Demônio Motosserra.' },
  C10: { nome: 'Demônio da Queda: Gravidade Invertida 🌌⬇️', custo: 680000000, mana: 84, dano: 920, tipo: 'ataque', desc: 'Trauma e queda livre.' },
  C11: { nome: 'Demônio da Escuridão 🌑👁️', custo: 1800000000, mana: 90, dano: 970, tipo: 'ataque', efeito: 'stun', desc: '970 dano + terror primordial 3 min!' },
  C12: { nome: 'Demônio da Morte: Apocalipse 💀👑', custo: 4500000000, mana: 96, dano: 998, tipo: 'ataque', desc: 'O medo primordial supremo.' }
};

const SOLO_HABS = {
  S1:  { nome: 'Mutilação das Sombras (Jin-Woo) 🗡️🌑', custo: 60000, mana: 18, dano: 190, tipo: 'ataque', desc: 'Corte duplo com Presas de Kasaka.' },
  S2:  { nome: 'Casull & Jackal (Alucard) 🔫🩸', custo: 200000, mana: 24, dano: 255, tipo: 'ataque', desc: 'Tiros sagrados explosivos.' },
  S3:  { nome: 'Poção de Cura do Sistema 🧪💙', custo: 1200000, mana: 36, cura: 580, tipo: 'cura', desc: 'Restaura +580 HP.' },
  S4:  { nome: 'Sopro de Kaisel & Igris 🐉⚔️', custo: 4500000, mana: 45, dano: 500, tipo: 'ataque', desc: 'Ataque combinado dos generais.' },
  S5:  { nome: 'Grito do Rei Formiga (Beru) 🐜👑', custo: 15000000, mana: 54, dano: 605, tipo: 'ataque', desc: 'Investida venenosa supersônica.' },
  S6:  { nome: 'Baskerville: Cão do Inferno (Alucard) 🐕‍🦺🩸', custo: 42000000, mana: 62, dano: 700, tipo: 'ataque', desc: 'Devorador das trevas.' },
  S7:  { nome: 'Autoridade do Governante 🖐️🌌', custo: 120000000, mana: 70, dano: 795, tipo: 'ataque', efeito: 'stun', desc: '795 dano + telecinese (paralisa 3 min)!' },
  S8:  { nome: 'Fúria de Bellion: Espada Centopeia ⚔️💜', custo: 320000000, mana: 78, dano: 870, tipo: 'ataque', desc: 'Golpe do Grande Marechal.' },
  S9:  { nome: 'Armadura do Dragão Negro (Jin-Woo) 🐉🖤', custo: 800000000, mana: 85, dano: 930, tipo: 'ataque', desc: 'Avatar colossal de mana.' },
  S10: { nome: 'Restrição Nível 0: Mar de Sangue (Alucard) 🦇🌊', custo: 1900000000, mana: 90, dano: 972, tipo: 'ataque', desc: 'Milhões de almas libertadas.' },
  S11: { nome: 'Sopro da Destruição (Antares) 🔥🐉', custo: 3200000000, mana: 94, dano: 990, tipo: 'ataque', desc: 'Chama do Monarca da Destruição.' },
  S12: { nome: 'ERGA-SE: Monarca das Sombras 👑🌌', custo: 5000000000, mana: 96, dano: 999, tipo: 'ataque', desc: 'Exército infinito de 10 milhões de sombras.' }
};

module.exports = { CSM_HABS, SOLO_HABS };
