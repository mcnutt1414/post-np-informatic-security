import { PRIME, add, sub, mul, div, mod, bigIntToHex, hexToBigInt } from "./field.js";
import { randomFieldElement } from "./otp.js";

/**
 * Evaluates polynomial f(x) = coeffs[0] + coeffs[1]*x + ... + coeffs[k-1]*x^(k-1) mod PRIME.
 */
function evalPolynomial(coeffs, x) {
  let result = 0n;
  let xPow = 1n;
  for (const c of coeffs) {
    result = add(result, mul(c, xPow));
    xPow = mul(xPow, x);
  }
  return result;
}

/**
 * Splits a 127-bit secret into `n` Shamir shares with threshold `k`.
 * Any `k` shares reconstruct the secret; any `k - 1` shares reveal 0 bits of
 * information, even under P = NP (information-theoretic security).
 */
export function splitSecret(secretBigInt, n = 5, k = 3) {
  if (k < 2 || k > n) {
    throw new Error(`Invalid Shamir parameters: threshold k=${k}, total n=${n}`);
  }
  const secret = mod(secretBigInt);
  const coeffs = [secret];
  for (let i = 1; i < k; i++) {
    coeffs.push(randomFieldElement());
  }

  const shares = [];
  for (let i = 1; i <= n; i++) {
    const x = BigInt(i);
    const y = evalPolynomial(coeffs, x);
    shares.push({
      x: i,
      yHex: bigIntToHex(y, 16),
    });
  }
  return shares;
}

/**
 * Reconstructs f(0) from at least `k` shares using Lagrange interpolation over GF(PRIME).
 */
export function reconstructSecret(shares) {
  if (!shares || shares.length < 2) {
    throw new Error("Need at least 2 shares to reconstruct");
  }
  let secret = 0n;

  for (let i = 0; i < shares.length; i++) {
    const xi = BigInt(shares[i].x);
    const yi = hexToBigInt(shares[i].yHex);

    let num = 1n;
    let den = 1n;
    for (let j = 0; j < shares.length; j++) {
      if (i === j) continue;
      const xj = BigInt(shares[j].x);
      // Lagrange basis polynomial L_i(0) = prod_{j!=i} (-x_j) / (x_i - x_j)
      num = mul(num, sub(0n, xj));
      den = mul(den, sub(xi, xj));
    }
    const lagrange = div(num, den);
    secret = add(secret, mul(yi, lagrange));
  }

  return mod(secret);
}

/**
 * Proactive Secret Sharing (Share Refresh):
 * Generates a random zero-constant polynomial g(x) where g(0) = 0, and adds
 * g(x_i) to every existing share y_i.
 *
 * Result:
 *   - Every node gets a brand-new share y'_i != y_i.
 *   - Old shares from before the refresh CANNOT be mixed with new shares.
 *   - The underlying secret f(0) + g(0) = f(0) remains unchanged!
 */
export function refreshShares(existingShares, k = 3) {
  const zeroCoeffs = [0n];
  for (let i = 1; i < k; i++) {
    zeroCoeffs.push(randomFieldElement());
  }

  return existingShares.map((share) => {
    const delta = evalPolynomial(zeroCoeffs, BigInt(share.x));
    const newY = add(hexToBigInt(share.yHex), delta);
    return {
      x: share.x,
      yHex: bigIntToHex(newY, 16),
    };
  });
}
