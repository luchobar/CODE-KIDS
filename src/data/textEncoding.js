/**
 * Utilidad de reparación de texto UTF-8 mal decodificado (mojibake CP437/CP850 o Latin-1)
 * para garantizar acentos, eñes y emojis limpios aunque provengan de registros previos en BD o caché.
 */

const CP437_HIGH_CHARS =
  '\u00C7\u00FC\u00E9\u00E2\u00E4\u00E0\u00E5\u00E7\u00EA\u00EB\u00E8\u00EF\u00EE\u00EC\u00C4\u00C5' +
  '\u00C9\u00E6\u00C6\u00F4\u00F6\u00F2\u00FB\u00F9\u00FF\u00D6\u00DC\u00A2\u00A3\u00A5\u20A7\u0192' +
  '\u00E1\u00ED\u00F3\u00FA\u00F1\u00D1\u00AA\u00BA\u00BF\u2310\u00AC\u00BD\u00BC\u00A1\u00AB\u00BB' +
  '\u2591\u2592\u2593\u2502\u2524\u2561\u2562\u2556\u2555\u2563\u2551\u2557\u255D\u255C\u255B\u2510' +
  '\u2514\u2534\u252C\u251C\u2500\u253C\u255E\u255F\u255A\u2554\u2569\u2566\u2560\u2550\u256C\u2567' +
  '\u2568\u2564\u2565\u2559\u2558\u2552\u2553\u256B\u256A\u2518\u250C\u2588\u2584\u258C\u2590\u2580' +
  '\u03B1\u00DF\u0393\u03C0\u03A3\u03C3\u00B5\u03C4\u03A6\u0398\u03A9\u03B4\u221E\u03C6\u03B5\u2229' +
  '\u2261\u00B1\u2265\u2264\u2320\u2321\u00F7\u2248\u00B0\u2219\u00B7\u221A\u207F\u00B2\u25A0\u00A0';

const CP437_CHAR_TO_BYTE = new Map();
for (let i = 0; i < CP437_HIGH_CHARS.length; i += 1) {
  CP437_CHAR_TO_BYTE.set(CP437_HIGH_CHARS[i], 0x80 + i);
}

const CP437_MOJIBAKE_RE = /[\u251C\u2261\u252C\u0393][\u0080-\uFFFF]/;
const LATIN1_MOJIBAKE_RE = /\u00C3[\u0080-\u00BF]|\u00C2[\u00A0-\u00BF]|\u00E2\u20AC[\u0090-\u00BF]/;

function decodeCp437Mojibake(text) {
  const bytes = [];
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (CP437_CHAR_TO_BYTE.has(text[i])) {
      bytes.push(CP437_CHAR_TO_BYTE.get(text[i]));
    } else {
      return text;
    }
  }
  try {
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
    return decoded;
  } catch {
    return text;
  }
}

function decodeLatin1Mojibake(text) {
  const bytes = [];
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code <= 0xff) {
      bytes.push(code);
    } else {
      return text;
    }
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
  } catch {
    return text;
  }
}

/**
 * Repara automáticamente cadenas con mojibake UTF-8 (CP437/CP850 o Latin-1) dejando intacto el texto sano.
 * @param {string} value
 * @returns {string}
 */
export function repairMojibake(value) {
  if (typeof value !== 'string' || !value) return value;
  let current = value;
  if (CP437_MOJIBAKE_RE.test(current)) {
    current = decodeCp437Mojibake(current);
  }
  if (LATIN1_MOJIBAKE_RE.test(current)) {
    current = decodeLatin1Mojibake(current);
  }
  return current;
}

/**
 * Repara recursivamente todas las cadenas dentro de objetos/arreglos provenientes de BD o caché.
 * @template T
 * @param {T} payload
 * @returns {T}
 */
export function deepRepairMojibake(payload) {
  if (typeof payload === 'string') return /** @type {any} */ (repairMojibake(payload));
  if (Array.isArray(payload)) return /** @type {any} */ (payload.map((item) => deepRepairMojibake(item)));
  if (payload && typeof payload === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(payload)) {
      out[k] = deepRepairMojibake(v);
    }
    return /** @type {any} */ (out);
  }
  return payload;
}
