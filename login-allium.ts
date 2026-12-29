import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
} from "@whiskeysockets/baileys";
import pino from "pino";
import qrcode from "qrcode-terminal";

const AUTH_DIR = "./auth_info_allium_novo";

async function reconectarAllium() {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: "silent" }),
    printQRInTerminal: false,
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log("\nEscaneie o QR Code no WhatsApp para o Allium:\n");
      qrcode.generate(qr, { small: true });
    }

    if (connection === "open") {
      console.log("\nAllium conectado e sessao salva em:", AUTH_DIR);
    }

    if (connection === "close") {
      const statusCode = (lastDisconnect?.error as { output?: { statusCode?: number } })
        ?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      console.log("Conexao fechada. Codigo:", statusCode, "Reconectar:", shouldReconnect);
      if (shouldReconnect) {
        reconectarAllium();
      }
    }
  });
}

reconectarAllium().catch((err) => {
  console.error("Erro fatal ao reconectar Allium:", err);
  process.exit(1);
});
