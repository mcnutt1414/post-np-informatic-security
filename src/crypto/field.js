// Exact finite-field arithmetic over the 127-bit Mersenne prime p = 2^127 - 1.
// Used by both Wegman-Carter universal-hash MACs and Shamir's Secret Sharing.

export const PRIME = (1n << 127n) - 1n;

export function mod(n, p = PRIME) {
  const r = n % p;
  return r >= 0n ? r : r + p;
}

export function add(a, b, p = PRIME) {
  return mod(a + b, p);
}

export function sub(a, b, p = PRIME) {
  return mod(a - b, p);
}

export function mul(a, b, p = PRIME) {
  return mod(a * b, p);
}

export function pow(base, exp, p = PRIME) {
  let result = 1n;
  let b = mod(base, p);
  let e = exp;
  while (e > 0n) {
    if (e & 1n) result = mod(result * b, p);
    b = mod(b * b, p);
    e >>= 1n;
  }
  return result;
}

// Multiplicative inverse via Fermat's Little Theorem: a^(p-2) mod p
export function inv(a, p = PRIME) {
  const x = mod(a, p);
  if (x === 0n) throw new Error("Cannot invert 0 in finite field");
  return pow(x, p - 2n, p);
}

export function div(a, b, p = PRIME) {
  return mul(a, inv(b, p), p);
}

export function bytesToBigInt(bytes) {
  let val = 0n;
  for (const byte of bytes) {
    val = (val << 8n) | BigInt(byte);
  }
  return val;
}

export function hexToBigInt(hex) {
  return BigInt("0x" + hex.replace(/^0x/, ""));
}

export function bigIntToHex(n, padBytes = 16) {
  return mod(n).toString(16).padStart(padBytes * 2, "0");
}
