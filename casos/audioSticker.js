const { proto, prepareWAMessageMedia } = require('@whiskeysockets/baileys');
const fs = require('fs');

function encodeVarint(val) {
  const bytes = [];
  let v = BigInt(val);
  while (v > 0x7Fn) {
    bytes.push(Number((v & 0x7Fn) | 0x80n));
    v >>= 7n;
  }
  bytes.push(Number(v));
  return Buffer.from(bytes);
}

function encodeField(fieldNum, wireType, data) {
  const tag = encodeVarint((BigInt(fieldNum) << 3n) | BigInt(wireType));
  if (wireType === 0) return Buffer.concat([tag, encodeVarint(data)]);
  return Buffer.concat([tag, encodeVarint(data.length), data]);
}

async function enviarAudioSticker(sock, from, msg, webpPath, oggPath) {
  const webpBuf = fs.readFileSync(webpPath);
  const oggBuf = fs.readFileSync(oggPath);

  if (oggBuf.length > 1200 * 1024) {
    throw new Error('Áudio maior que 1200 KB');
  }

  const audioPrep = await prepareWAMessageMedia(
    { audio: oggBuf, mimetype: 'audio/ogg; codecs=opus', ptt: false },
    { upload: sock.waUploadToServer }
  );

  const audioBytes = proto.Message.AudioMessage.encode(audioPrep.audioMessage).finish();
  const origEncode = proto.Message.encode;

  proto.Message.encode = function (message, writer) {
    if (message && message.stickerMessage && message._isAudioSticker) {
      const copy = Object.assign({}, message);
      const stkMsg = copy.stickerMessage;
      delete copy.stickerMessage;
      delete copy._isAudioSticker;

      const baseBytes = origEncode.call(this, copy, writer).finish();
      const stkBytes = proto.Message.StickerMessage.encode(stkMsg).finish();

      const fullSticker = Buffer.concat([
        stkBytes,
        encodeField(24, 0, 0),
        encodeField(26, 2, audioBytes)
      ]);

      const innerMsg = encodeField(26, 2, fullSticker);
      const wrapper134 = encodeField(134, 2, encodeField(1, 2, innerMsg));
      const finalBytes = Buffer.concat([baseBytes, wrapper134]);

      return { finish: () => finalBytes };
    }
    return origEncode.call(this, message, writer);
  };

  try {
    await sock.sendMessage(from, { sticker: webpBuf, _isAudioSticker: true }, { quoted: msg });
  } finally {
    proto.Message.encode = origEncode;
  }
}

module.exports = { enviarAudioSticker };
