type GlobalWithCrypto = typeof globalThis & {
  crypto?: {
    getRandomValues?: <T extends ArrayBufferView>(array: T) => T;
  };
};

const g = globalThis as GlobalWithCrypto;

if (!g.crypto) {
  g.crypto = {} as any;
}

// Polyfill crypto.getRandomValues for React Native Hermes where @base44/sdk's
// `uuid` dependency requires it for non-cryptographic request/session IDs.
if (typeof g.crypto.getRandomValues !== "function") {
  g.crypto.getRandomValues = <T extends ArrayBufferView>(array: T): T => {
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
    return array;
  };
}
