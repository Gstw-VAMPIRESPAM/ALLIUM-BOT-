const POOL_ROTATIVO = [
  { id: '6', nome: 'Chicote Sangrento 🪢', desc: '+50% 🩸 nas próx. 3 caçadas', preco: 450, campo: 'chicotes', add: 3 },
  { id: '7', nome: 'Bíblia do Rei 📕', desc: 'Reflete o próx. roubo com multa', preco: 850, campo: 'biblias', add: 1 },
  { id: '8', nome: 'Trevo Carmesim 🍀', desc: '+15% sorte na próx. aposta', preco: 1100, campo: 'trevos', add: 1 },
  { id: '9', nome: 'Coroa Vazia 👑', desc: '+20% XP permanente (até 5x)', preco: 2500, campo: 'coroas', add: 1 },
  { id: '10', nome: 'Máscara de Pedra 🗿', desc: '+40% 🩸 no retorno do *afk', preco: 4000, campo: 'mascaras', add: 1 },
  { id: '11', nome: 'Pacto de Sangue 📜', desc: 'Devolve 50% se perder aposta', preco: 2500, campo: 'pactos', add: 1 },
  { id: '12', nome: 'Tomo Vazio 📘', desc: 'Zera cooldown (*tomo)', preco: 1800, campo: 'tomos', add: 1 },
  { id: '13', nome: 'Anel de Prata 💍', desc: 'Dobra o próximo *diario', preco: 3200, campo: 'aneis', add: 1 },
  { id: '14', nome: 'Candelabro Sombrio 🕯️', desc: 'Aumenta chance de Jackpot', preco: 1600, campo: 'candelabros', add: 1 },
  { id: '15', nome: 'Lâmina Cruzada 🪃', desc: 'Vantagem na próxima *masmorra', preco: 2200, campo: 'laminas', add: 1 },
  { id: '16', nome: 'Elixir da Imortalidade 🧪', desc: 'Impede zerar saldo na derrota', preco: 5500, campo: 'elixires', add: 1 },
  { id: '17', nome: 'Espelho Sombrio 🪞', desc: 'Copia título (*espelho @u)', preco: 3000, campo: 'espelhos', add: 1 },
  { id: '18', nome: 'Ampulheta Carmesim ⌛', desc: 'Troca sua loja (*ampulheta)', preco: 2800, campo: 'ampulhetas', add: 1 },
  { id: '19', nome: 'Orbe da Lua Cheia 🌕', desc: '2x na próx. caça (*luacheia)', preco: 3800, campo: 'orbes', add: 1 },
  { id: '20', nome: 'Pentagrama Obscuro 🔯', desc: 'Drena 10% 🩸 (*pentagrama @u)', preco: 6500, campo: 'pentagramas', add: 1 }
];

function getRotacaoAtual(offsetExtra = 0) {
  const janela = Math.floor(Date.now() / (2 * 60 * 60 * 1000)) + offsetExtra;
  const minsRest = Math.ceil(((Math.floor(Date.now() / (2 * 60 * 60 * 1000)) + 1) * 2 * 60 * 60 * 1000 - Date.now()) / 60000);
  const selecionados = [];
  for (let i = 0; i < 6; i++) {
    const item = POOL_ROTATIVO[(janela + i * 2) % POOL_ROTATIVO.length];
    const hash = (janela * 37 + Number(item.id) * 19) % 100;
    const esgotado = hash < 28; // ~28% de chance de vir esgotado (0 unidades) na rotação
    const limite = esgotado ? 0 : (((janela * 31 + Number(item.id) * 17) % 196) + 5);
    selecionados.push({ ...item, limiteRotacao: limite });
  }
  return { janela, minsRest, itens: selecionados };
}

module.exports = { POOL_ROTATIVO, getRotacaoAtual };
