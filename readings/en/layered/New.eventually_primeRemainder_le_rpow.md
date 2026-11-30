## What this proof uses
- Standing assumptions: `q₀ ≥ 1` divisible by `18480`; a prime `d` with `d ≡ q₀/2 − 1` modulo `q₀`; `ε > 0`. `R = R_{q₀}` is the remainder built from this `d`.
- The remainder: for `q ≥ 1` and a prime `d`, `R_q(x) = Σ_{1 ≤ n ≤ x} λ(n) (1/n − 1/x) − log x / φ(q) − c_q` (`λ` and `c_q`: next lines). In the reader's words, `R_q(x)` is the error of the weighted sum over prime powers `n ≡ 1` modulo `q` (non-residues modulo `d` counted twice, powers of `d` once) from its expected size `log x / φ(q)`, less a constant. {lean New.primeRemainder}
- Through the remainder, the weight: `λ(n) = Λ(n) (1 − (n/d))` for `n ≡ 1` modulo `q` and `0` otherwise, with `Λ` the von Mangoldt function and `(n/d)` the Legendre symbol; `1 − (n/d)` is `0` on nonzero squares modulo `d`, `2` on non-squares and `1` on multiples of `d`. {lean New.lambdaKResidueClass}
- Through the remainder, its constant: `c_q = Re G_q(1)` (next line); when `d ≠ 2` and `d` does not divide `q`, the definition's own description makes `c_q` the constant for which `R_q(x) → 0` as `x → ∞`. {lean New.primeRemainder}
- Through its constant, `G_q`: `G_q(s) = (Σ_ψ (E'/E(s, ψ (·/d)) − E'/E(s, ψ)) − 1) / φ(q)`: the sum runs over the characters `ψ` modulo `q`, `E'/E` is the logarithmic derivative, `E(s, ψ)` is `L(s, ψ)` (times `s − 1` when `ψ` is principal) and `ψ (·/d)` is `ψ` twisted by the Legendre symbol, the `1` is subtracted once from the whole sum, and the result is divided by `φ(q)`. {lean New.logDerivMean} {lean New.entireL}
- The parameters: a modulus `q₀` divisible by `18480` and a prime `d`, with `q₀` dividing `2 (d + 1)` but not `d + 1` (the congruence `d ≡ q₀/2 − 1` modulo `q₀`, in that form). {lean New.Parameters}
- The congruence in that form: for `q₀ > 0` even and `d ≡ q₀/2 − 1` modulo `q₀`, `q₀` divides `2 (d + 1)` and does not divide `d + 1`. {lean New.dvd_two_mul_succ_and_not_dvd_succ}
- The bound at integers: for parameters `P` and every `ε` with `0 < ε < 1/100`, `R_{q₀}(x) ≤ (64 φ(q₀) + 3) x^(−1/2 + 6ε)` for all large integers `x`. Order: ∀ P ∀ ε, then eventually in `x`. {lean New.eventually_primeRemainder_natCast_le}
- Between a point and its floor: for a prime `d`, `q ≥ 1` and real `y ≥ 2`, `R_q(y) − R_q(⌊y⌋) ≤ 26/y`. {lean New.primeRemainder_sub_primeRemainder_floor_le}
- Powers of the floor: for `y ≥ 2` and `−1 ≤ t ≤ 0`, `⌊y⌋^t ≤ 2 y^t`, since `y/2 ≤ ⌊y⌋`. {lean New.natFloor_rpow_le_two_mul_rpow}

## Proof
1. The modulus `q₀` and the prime `d` form parameters: the congruence is put in the form the parameters ask for. {lean lines 203-208}
2. Choose `δ = min(1/200, ε/7)`, so that `0 < δ < 1/100` and `7δ ≤ ε`. {lean lines 210-213}
3. Put `C = 64 φ(q₀) + 3` and `t = −1/2 + 6δ`; then `−1 ≤ t ≤ 0`. {lean lines 214-217}
4. By the bound at integers with `δ`, `R(⌊y⌋) ≤ C ⌊y⌋^t` for all large real `y`, as `⌊y⌋` tends to infinity with `y`. {lean lines 218-219}
5. For all large `y`, `2C + 26 ≤ y^δ`, as `δ > 0`. {lean lines 220-221}
6. Take `y ≥ 2` large enough for steps 4 and 5; then `R(y) ≤ (2C + 26) y^t ≤ y^(δ + t) ≤ y^(−1/2 + ε)`. {lean lines 222-235}
   1. `R(y) ≤ R(⌊y⌋) + 26/y ≤ C ⌊y⌋^t + 26 y^(−1)`, by the step between a point and its floor and by step 4. {lean lines 225-228}
   2. `C ⌊y⌋^t + 26 y^(−1) ≤ 2C y^t + 26 y^t`, by the powers of the floor, and since `y ≥ 1` and `t ≥ −1`. {lean lines 229-232}
   3. `(2C + 26) y^t ≤ y^δ y^t = y^(δ + t)` by step 5, and `δ + t = −1/2 + 7δ ≤ −1/2 + ε` by step 2. {lean lines 233-235}

## About this proof
The one-sided bound says that the remainder of the weighted prime sum, built from a prime `d` of the class `q₀/2 − 1`, is at most `y^(−1/2 + ε)` for all large real `y`, for every `ε > 0`. It is the bound that the main theorem feeds into the one-sided criterion. This proof only moves the bound from integers to real numbers and cleans the exponent. The bound at integers is the real content: it has the constant `64 φ(q₀) + 3` and the exponent `−1/2 + 6δ`. Passing from `⌊y⌋` to `y` costs at most `26/y`, and the constant is absorbed by a spare `y^δ`, which is why `δ` is chosen with `7δ ≤ ε`. Nothing else of weight is used here.

## Not opened
- The proof of the bound at integers (the main inequality at admissible data and the prime number theorem at a larger cut-off).
- The proof of the step between a point and its floor (a bound on the change of the remainder over an interval).
- Why the bound asks for `18480 ∣ q₀`.
