## What this proof uses

- Standing assumptions: `d` is a prime and `q ≥ 1`.
- The remainder: for `q ≥ 1` and a prime `d`, `R_q(x) = Σ_{1 ≤ n ≤ x} λ(n) (1/n − 1/x) − log x / φ(q) − c_q`, with `c_q = Re G_q(1)` (next lines). In words, the error of a weighted sum over prime powers `n ≡ 1` modulo `q` from its expected size `log x / φ(q)`. {lean New.primeRemainder}
- The weight: `λ(n) = Λ(n) (1 − (n/d))` for `n ≡ 1` modulo `q` and `0` otherwise, with `Λ` the von Mangoldt function and `(n/d)` the Legendre symbol. {lean New.lambdaKResidueClass}
- The constant's function `G_q`: `G_q(s) = (Σ_ψ (E'/E(s, ψ (·/d)) − E'/E(s, ψ)) − 1) / φ(q)`, over the characters `ψ` modulo `q`, where `E'/E` is the logarithmic derivative, `E(s, ψ)` is `L(s, ψ)` (times `s − 1` when `ψ` is principal) and `ψ (·/d)` is `ψ` multiplied by the Legendre symbol `(·/d)`. {lean New.logDerivMean} {lean New.entireL}
- The transform of the remainder: for `d` odd, `q` prime to `d` and `Re s > 2`, `∫_0^∞ R_q(e^v) e^{(1 - s) v} dv = (G_q(s)/s - c_q)/(s - 1)`. {lean New.integral_primeRemainder}
- The value at 1 is real: `G_q(1)` is real, so `c_q = G_q(1)`. {lean New.ofReal_re_logDerivMean_one}
- The remainder is Lipschitz in log y: `|R_q(e^v) - R_q(e^u)| ≤ 26 (v - u)` for `0 ≤ u ≤ v ≤ u + 1`. {lean New.abs_primeRemainder_exp_sub_le}
- The mean logarithmic derivative over s, near Re s = 1: for all large `l`, at every `s` with `Re s ≥ 1 - l^{-26}` and `|s| ≤ e^l`, `G_q(s)/s` is complex differentiable and `|G_q(s)/s| ≤ l^{26}`. {lean New.eventually_norm_logDerivMean_div_le}
- A Tauberian theorem: if `R` is measurable and Lipschitz on `v ≥ 0`, its transform is `(F(s) - F(1))/(s - 1)` for `Re s > 2`, and for all large `l`, at every `s` with `Re s ≥ 1 - l^{-A}` and `|s| ≤ e^l`, `F` is complex differentiable and `|F(s)| ≤ l^A`, then `|R(v)| ≤ v^{-B}` for every `B` and all large `v`. {lean New.eventually_abs_le_inv_pow_of_transform}

## Proof

1. With `R(v) = R_q(e^v)` and `F(s) = G_q(s)/s`, the transform of `R` is `(F(s) - F(1))/(s - 1)` for `Re s > 2`. {lean lines 220-223} {ai}
   Why the constant is `c_q`. The Tauberian theorem needs the transform in this form, which has no pole at `s = 1`. Our reading, not stated in the Lean text: the constant subtracted in `R_q` is exactly what removes that pole. What the text does show is that `c_q` equals `F(1)`. The next result in the file reads this the other way round: `c_q` is the limit of `∑_{n ≤ y} λ(n) (1/n - 1/y) - (log y)/φ(q)`.
   1. By the transform of the remainder, the transform of `R` is `(G_q(s)/s - c_q)/(s - 1)` for `Re s > 2`. {lean lines 221-223}
   2. Since `G_q(1)` is real, `c_q = G_q(1) = F(1)`. {lean lines 223-223}
2. The Tauberian theorem, applied to `R` and `F` with `A = 26`, gives `|R_q(e^v)| ≤ v^{-B}` for all large `v`. {lean lines 224-226}
   1. `R` is measurable: the Lean unfolds `R(v) = R_q(e^v)` into finite sums over `1 ≤ n ≤ ⌊e^v⌋` of `λ(n)` times powers of `n`, divided by powers of `e^v`, minus `v / φ(q)` and the constant `c_q`. {lean lines 225-225}
   2. `R` is Lipschitz: `|R(v) - R(u)| ≤ 26 (v - u)` for `0 ≤ u ≤ v ≤ u + 1`. {lean lines 226-226} {ai}
      Why the count is smoothed. The sum in `R_q` is `∑ λ(n) (1/n - 1/y)`, not `∑_{n ≤ y} λ(n)`. The smoothing makes `R_q` an integral of the unsmoothed count error, `R_q(y) = ∫_1^y ℰ_q(t) t^{-2} dt - c_q` for `y ≥ 1`, and so Lipschitz in `log y`, which the Tauberian theorem needs.
   3. For all large `l`, at every `s` with `Re s ≥ 1 - l^{-26}` and `|s| ≤ e^l`, `F` is complex differentiable and `|F(s)| ≤ l^{26}`. {lean lines 226-226} {ai}
      Where the arithmetic enters: only here. Behind this bound is a region `Re s ≥ 1 - l^{-25}`, `|s| ≤ e^l` free of zeros of each `E_ψ` and of each twisted `E_{ψ χ_K}`, with the bound `2 l^{25}` for the logarithmic derivative there. The exponent `26` in place of `25` absorbs a constant depending on the number of characters mod `q`.
3. Putting `v = log y` gives `|R_q(y)| ≤ (log y)^{-B}` for all large `y`. {lean lines 227-228}

## About this proof

The proof is one application of a Tauberian theorem; everything hard is in the results it uses.

In classical terms the statement is the prime number theorem for the primes `≡ 1` mod `q`, counted with the weights `λ`, with an error smaller than every power of `log y`. The order of the quantifiers is `B` first, then "for all large `y`", so the threshold may depend on `B`, `d` and `q`. The repository's comment adds that the statement also follows from the Siegel–Walfisz theorem.

How much is saved: every power of `log y`. Our reading, not stated in the Lean text: no more than that, since the zero-free region narrows as `l` grows, so this proof gives no power of `y`. Compare the hypothesis of the one-sided criterion, a bound `R_q(x) ≤ x^{β - 1}` from above only, with `β > 1/2`. For `β < 1` that is a power of `x`, far more than this theorem gives. Our reading, not stated in the Lean text: the criterion asks for a power saving, the kind that corresponds to a zero-free half-plane `Re s > β`, and this theorem supplies the saving that is proved without any such hypothesis.

## Not opened

- The proofs of the transform of the remainder, of the value at 1 being real, of the bound near the line `Re s = 1` and of the Tauberian theorem (their statements and comments were read).
- Mathlib's definitions of the residue-class weight, the logarithmic derivative and Dirichlet characters; the repository's library definitions of the Legendre character, the L-function with its pole removed and the quadratic twist.
