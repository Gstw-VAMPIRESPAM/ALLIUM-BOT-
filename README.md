# 🦇 ALLIUM BOT

Bot multifuncional para WhatsApp desenvolvido em Node.js (Baileys) com sistema completo de Economia Vampírica, Cassino Progressivo, Clãs, Bolsa de Valores, 20 Familiares evolutivos, Vinil Interativo, Downloads de Mídia, Livros completos em PDF e Inteligência Artificial Multimodal.

---

## ✨ Principais Recursos

* 🩸 **Economia, Clãs & Bolsa:** Sistema de saldo com formatação até sextilhões, missões diárias (`*missoes`), baú misterioso (`*bau`), fundação e guerra de clãs (`*cla`, `*guerra`), ações dinâmicas (`*bolsa`) e investimentos (`*investir`).
* 🐾 **20 Familiares Evolutivos:** Caixas misteriosas (`*caixapet`), evolução até o Nível 10 (`*evoluirpet`), 2 slots simultâneos e habilidades únicas como o **Urubu do Pix** (`*urubudopix`) e **Filhote de Lobisomem** (`*luacheiapet`).
* 🎰 **Cassino & Duelos PvP:** Roleta Russa progressiva com escolha de balas (`*rr`), Blackjack 21 (`*21`), Campo Minado 3x3 (`*minas`), Slots hardcore (`*slots`), Duelo de Dados (`*casada`) e Duelo de Moedas com d10 (`*duelomoedas`) — aceitando porcentagens (`50%`), frações (`½`, `¾`) e sufixos (`k`, `m`, `b`, `t`, `sx`).
* 🎧 **Mídia, Vinil & Downloads:** Busca e download em MP3 com capa oficial ou MP4 (`*play`), gerador de disco de vinil interativo (`*vinil`), embutidor de capa em áudio (`*capa`), downloads do TikTok/Instagram/YouTube (`*tt`, `*ig`, `*yt`), hospedagem no Catbox (`*catbox`) e compressor de vídeo (`*compactar`).
* 📚 **Utilitários & Jogos:** Busca e envio de livros completos em `.pdf` (`*livro`), previsão do tempo por bairro/cidade para hoje e amanhã (`*previsao`, `*amanha`), Quiz infinito com timer anti-trapaça (`*quiz`), Reflexo (`*rapido`), Termo (`*termo`) e Correio Anônimo (`*correio`).
* 🧠 **IA Multimodal & Suporte:** Assistente integrado (`*allium`) que explica qualquer comando e modo interativo que enxerga fotos, lê figurinhas e ouve áudios.

---

## 📲 Instalação Rápida no Termux (Android)

### 1. Instalar Dependências e Clonar o Repositório
Abra o **Termux** e cole o bloco abaixo:

```bash
pkg update -y && pkg upgrade -y && pkg install -y git nodejs ffmpeg python && pip install -q yt-dlp

URL=$(printf "https:%s%s%s/%s" "/" "/" "github.com" "Gstw-VAMPIRESPAM/ALLIUM-BOT-")

git clone "$URL" allium-bot && cd allium-bot && npm install
```

### 2. Configurar Dono e Chave API (Gemini)
Ainda dentro da pasta `allium-bot`, substitua pelo seu número (com DDD, ex: `5592999999999`), seu nome e sua chave gratuita do Google AI Studio:

```bash
node -e "const fs=require('fs');let c=fs.readFileSync('config.js','utf8');c=c.replace(/numeroDono:\s*'[^']*'/,\"numeroDono: '5592999999999'\").replace(/nomeDono:\s*'[^']*'/,\"nomeDono: 'SeuNome'\");fs.writeFileSync('config.js',c);"

echo "GEMINI_API_KEY=SUA_CHAVE_AQUI" > .env
```

### 3. Iniciar o Bot (Modo Anti-Queda)
```bash
chmod +x start.sh && ./start.sh
```
*(Escaneie o QR Code ou digite o código de pareamento no seu WhatsApp).*

---

## 🔄 Como Atualizar o Bot
Sempre que houver novidades no repositório, rode dentro da pasta `allium-bot`:

```bash
cd ~/allium-bot && git pull && npm install && ./start.sh
```
