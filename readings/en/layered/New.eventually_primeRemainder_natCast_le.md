## What this proof uses
- Standing assumptions: parameters `P`, with modulus `q₀` and prime `d`; `0 < ε < 1/100`. `R_q` is the remainder built from this `d`; `R = R_{q₀}`, and `R₁` is the remainder for `q = 1`.
- The remainder: for `q ≥ 1` and a prime `d`, `R_q(x) = Σ_{1 ≤ n ≤ x} λ(n) (1/n − 1/x) − log x / φ(q) − c_q` (`λ` and `c_q`: next lines). In the reader's words, `R_q(x)` is the error of the weighted sum over prime powers `n ≡ 1` modulo `q` (non-residues modulo `d` counted twice, powers of `d` once) from its expected size `log x / φ(q)`, less a constant. {lean New.primeRemainder}
- Through the remainder, the weight: `λ(n) = Λ(n) (1 − (n/d))` for `n ≡ 1` modulo `q` and `0` otherwise, with `Λ` the von Mangoldt function and `(n/d)` the Legendre symbol; `1 − (n/d)` is `0` on nonzero squares modulo `d`, `2` on non-squares and `1` on multiples of `d`. {lean New.lambdaKResidueClass}
- Through the remainder, its constant: `c_q = Re G_q(1)` (next line); when `d ≠ 2` and `d` does not divide `q`, the definition's own description makes `c_q` the constant for which `R_q(x) → 0` as `x → ∞`. {lean New.primeRemainder}
- Through its constant, `G_q`: `G_q(s) = (Σ_ψ (E'/E(s, ψ (·/d)) − E'/E(s, ψ)) − 1) / φ(q)`: the sum runs over the characters `ψ` modulo `q`, `E'/E` is the logarithmic derivative, `E(s, ψ)` is `L(s, ψ)` (times `s − 1` when `ψ` is principal) and `ψ (·/d)` is `ψ` twisted by the Legendre symbol, the `1` is subtracted once from the whole sum, and the result is divided by `φ(q)`. {lean New.logDerivMean} {lean New.entireL}
- Data at every large scale: for parameters `P` and `0 < ε < 1/100`, for all large integers `x` there are admissible data `D` (`D` and its scales: next line) with `D.x = x`, `log b ≤ 2 x^ε`, `√x ≤ m` and `x^(ε/12) ≤ log x₁`. Order: ∀ P ∀ ε, eventually in `x`, ∃ D. {lean New.eventually_exists_data_scales}
- Through data at every large scale, admissible data: a term `D` bundles all the choices the main inequality needs, among them integer scales `x`, `x₁`, `b` with `x^(10⁶) ≤ x₁` and `x₁^(10⁶) ≤ b`, and a power of two `m` in `[√x, 2√x]`. {lean New.Data}
- The prime number theorem far out: for parameters `P` and `ε > 0`, for all large integers `x` and every `l ≥ x^(ε/12)`, both `|R(e^l)|` and `|R₁(e^l)|` are at most `x^(−2)`. Order: ∀ P ∀ ε, eventually in `x`, ∀ l. {lean New.eventually_abs_primeRemainder_exp_le}
- The bound at admissible data: for admissible data `D`, `R(x) ≤ φ(q₀) log⁶ b / m + |R(x₁)| + log b · |R₁(x₁)|`. {lean New.Data.primeRemainder_le}

## Proof
1. For all large integers `x` at once, there are admissible data `D` at `x` with the four scale conditions, and the prime number theorem far out holds at `x`. {lean lines 131-133}
2. As `log x₁ ≥ x^(ε/12)`, the prime number theorem far out at `l = log x₁` gives `|R(x₁)| ≤ x^(−2)` and `|R₁(x₁)| ≤ x^(−2)`. {lean lines 136-137}
3. The bound at admissible data gives `R(x) ≤ φ(q₀) log⁶ b / m + |R(x₁)| + log b · |R₁(x₁)|`. {lean lines 147-149}
4. With `log b ≤ 2 x^ε`, `m ≥ √x` and step 2, this is at most `φ(q₀) (2 x^ε)^6 / √x + x^(−2) + 2 x^ε x^(−2)`. {lean lines 150-152}
5. Each term is at most a multiple of `x^(−1/2 + 6ε)`, so `R(x) ≤ (64 φ(q₀) + 3) x^(−1/2 + 6ε)`. {lean lines 153-155}
   1. `(x^ε)^6 / √x = x^(−1/2 + 6ε)`; with `(2 x^ε)^6 = 2^6 (x^ε)^6`, which the last step expands, this gives the `64 φ(q₀)`. {lean lines 144-146}
   2. `x^(−2) ≤ x^(−1/2 + 6ε)` and `x^ε x^(−2) ≤ x^(−1/2 + 6ε)`, as `x ≥ 1` and `ε > 0`; they give the `3`. {lean lines 139-143}

## About this proof
The bound at integers says that the remainder of the weighted prime sum, at a large integer `x`, is at most `(64 φ(q₀) + 3) x^(−1/2 + 6ε)`. The proof puts three inputs together at the scale `x`. Admissible data exist at every large `x`, with `log b` and `m` tied to `x`. The bound at admissible data controls `R(x)` by a main term `φ(q₀) log⁶ b / m` plus the remainders at the much larger cut-off `x₁`. The prime number theorem makes those remainders at `x₁` smaller than `x^(−2)`, because `x₁` is far out. The main term then gives the exponent: `log⁶ b / m` is about `x^(6ε) / √x`. The depth is in the bound at admissible data (the main inequality) and in the existence of the data.

## Not opened
- The proof of the bound at admissible data (the main inequality divided by `m a #Φ_b`).
- The proof that admissible data exist at every large scale.
- The proof of the prime number theorem bound for the remainder.
