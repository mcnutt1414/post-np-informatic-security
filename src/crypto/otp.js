import crypto from "node:crypto";
import { PRIME, add, mul, mod, bytesToBigInt, bigIntToHex } from "./field.js";

/**
 * Physical Entropy Source abstraction.
 * In production, replace crypto.randomBytes with a hardware QRNG (e.g., photon
 * beam-splitter) or TRNG + Von Neumann extractor. In this v1 prototype, OS
 * entropy models the pre-shared physical key pool.
 */
export function randomFieldElement() {
  // Rejection sampling to guarantee exact uniform distribution over [0, PRIME - 1]
  while (true) {
    const buf = crypto.randomBytes(16);
    // Clear top bit so value is in [0, 2^127 - 1]
    buf[0] &= 0x7f;
    const candidate = bytesToBigInt(buf);
    if (candidate < PRIME) {
      return candidate;
    }
  }
}

export function randomBytes(length) {
  return crypto.randomBytes(length);
}

/**
 * Encodes an arbitrary UTF-8 message into a polynomial hash over GF(PRIME)
 * using the one-time random key `a` (Poly1305 / Wegman-Carter style).
 *
 * For a message split into 15-byte chunks m_1..m_L:
 *   H_a(M) = (m_1 * a^L + m_2 * a^(L-1) + ... + m_L * a) mod PRIME
 *   Tag    = (H_a(M) + b) mod PRIME
 *
 * Security: Information-theoretically secure even if P = NP, as long as (a, b)
 * is truly random and NEVER reused.
 */
export function computeWegmanCarterMac(message, keyA, keyB) {
  const bytes = Buffer.from(
    typeof message === "string" ? message : JSON.stringify(message),
    "utf8"
  );
  const chunkSize = 15; // 120 bits < 127-bit PRIME
  let acc = 0n;

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    // Prefix with 0x01 so trailing zero bytes are unambiguous
    const prefixed = Buffer.concat([Buffer.from([0x01]), chunk]);
    const m = mod(bytesToBigInt(prefixed));
    acc = mul(add(acc, m), keyA);
  }

  // Mix in exact byte length
  acc = mul(add(acc, BigInt(bytes.length)), keyA);
  const tag = add(acc, keyB);
  return bigIntToHex(tag, 16);
}

export function verifyWegmanCarterMac(message, keyA, keyB, expectedTagHex) {
  const actual = computeWegmanCarterMac(message, keyA, keyB);
  const bufA = Buffer.from(actual, "hex");
  const bufB = Buffer.from(expectedTagHex, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * True One-Time Pad (XOR) encryption/decryption for message confidentiality.
 */
export function otpXor(dataBuffer, padBuffer) {
  if (padBuffer.length < dataBuffer.length) {
    throw new Error("One-Time Pad slice is shorter than payload");
  }
  const out = Buffer.alloc(dataBuffer.length);
  for (let i = 0; i < dataBuffer.length; i++) {
    out[i] = dataBuffer[i] ^ padBuffer[i];
  }
  return out;
}

/**
 * Generates a paired pool of N single-use OTP slices (default: 100).
 * Each slice has:
 *   - index: 0..N-1
 *   - a, b: 127-bit field elements for Wegman-Carter MAC authentication
 *   - padHex: 64-byte random pad for OTP confidentiality
 *   - burned: boolean (enforces strict single-use!)
 */
export function generateOtpPool(ownerId, count = 100, entropySource = "Simulated-QRNG-50/50-Splitter") {
  const slices = [];
  for (let i = 0; i < count; i++) {
    slices.push({
      index: i,
      a: randomFieldElement(),
      b: randomFieldElement(),
      padHex: randomBytes(256).toString("hex"),
      burned: false,
      burnedAt: null,
      burnedFor: null,
    });
  }
  return {
    ownerId,
    entropySource,
    totalCount: count,
    createdAt: new Date().toISOString(),
    slices,
  };
}

/**
 * Deep-clones a pool so the user's hardware device and a custodian node hold
 * independent burn trackers of the exact same pre-shared random pool.
 */
export function cloneOtpPool(pool) {
  return {
    ...pool,
    slices: pool.slices.map((s) => ({ ...s })),
  };
}
