#!/data/data/com.termux/files/usr/bin/bash
mkdir -p dados sessao
[ ! -f .env ] && echo "GEMINI_API_KEY=" > .env
npm install
echo "✅ Tudo pronto! Iniciando Allium Bot..."
chmod +x start.sh
./start.sh
