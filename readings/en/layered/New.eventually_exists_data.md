## What this proof uses
- Standing assumptions: parameters `P`, a multiple `q₀` of `18480` and a prime `d`, with `K = ℚ(√−d)`; and `0 < ε < 1/100`. {lean New.eventually_exists_data} {lean New.Parameters}
- The data (`Data P`): integer scales `x`, `x₁`, `b`, also given by their logarithms; the number `m` of lifts; the rank `r`; the exponent `s` of the field `E = K(ζ)`, `ζ` of order `q₁`; a set of `b`-places; primes `p₀ ≠ p₁` and `N`; and integers of `K` and of `E` whose products with their conjugates are `p₀ p₁` and `N`. {lean New.Data}
- The order (1.3.65): `q₁ = q₀ · 3^(⌊log₃ s⌋ + 5) · 2^s`, for `s` the exponent of the data. {lean New.Data.q₁} {lean New.Parameters.q₁} {lean New.towerDeg}
- Large scales (`IsLargeScale`): `W` is a large scale for `y` with exponent `ν` if `0 < ν`, `100 (6 log W + 1) ≤ y`, `99 q₀ d y ≤ ν log W`, `log W` is large against a constant of `q₀` and `d`, and `W` is at least `2 · 10⁶ y`, `(5184 y)^ν`, `7776 y ν 2^ν`, `ν + 1` and `2h + 2`, `h` the class number of `K`. {lean New.Parameters.IsLargeScale}
- A large scale exists (1.3.206): some `ν` makes `W = x^(ε/6)` a large scale for `log x` with exponent `ν` at every large integer `x`. {lean New.Parameters.exists_eventually_isLargeScale}
- Prime windows (`exists_prime_modEq_one_log_mem`): if `L ≠ 0`, `4 ∣ L` and `A` is fixed, for all large `W` there is a prime `p ≡ 1` mod `L^j` with `U ≤ log p ≤ U + W`, whenever `1 < j`, `L^j ≤ W^A` and `W ≤ U ≤ W^A`. {lean New.exists_prime_modEq_one_log_mem}
- Admissible data at `x` and `W` (`IsAdmissibleData`): `m` the least power of `2` with `m ≥ √x`; `r` the least power of `3` with `r ≥ x⁵`; `2^s = m^22`; `b` the least multiple of `q₁ ⌊exp W⌋` above `exp(W⁶)`; and `b`-places, primes and integers as in the data, with conditions on their sizes and residues. {lean New.Parameters.IsAdmissibleData}
- They exist (1.3.216): if `W` is a large scale for `log x` with exponent `ν`, and each window `[U, U + W]` with `W ≤ U ≤ W^(ν+7)` holds the logarithm of a prime `≡ 1` modulo each `(q₀ d)^j ≤ W^(ν+7)`, `j > 1`, then admissible data exist at `x` and `W`. {lean New.Parameters.IsLargeScale.exists_isAdmissibleData}
- They are fields of data (1.3.215): for every large integer `x`, admissible data at `x` and `W = x^(ε/6)` are the fields of some `D : Data P` (`HasFields`: same `x`, `m`, `r`, `s`, `b`, and `x₁ = ⌊exp W⌋`), with `W − 1 ≤ log x₁` and `x^ε ≤ log b ≤ x^ε + 1`. {lean New.eventually_exists_data_of_isAdmissibleData} {lean New.Data.HasFields}
- A power (1.3.202): `(x^(ε/6))^6 = x^ε`. {lean New.rpow_div_six_pow_six}
- The conclusion (1.3.217): for all large integers `x`, some `D : Data P` has integer scale `x`, `x₁ = ⌊exp(x^(ε/6))⌋`, `b` the least multiple of `q₁ x₁` above `exp(x^ε)`, `m` and `r` as for admissible data, `x^(ε/6) − 1 ≤ log x₁` and `x^ε ≤ log b ≤ x^ε + 1`. Order: ∀ P ∀ ε, eventually in `x`, ∃ D. {lean New.eventually_exists_data}

## Proof
1. Fix `ν` from 1.3.206, so that `W = x^(ε/6)` is a large scale for `log x` with exponent `ν` at all large integers `x`. {lean lines 907-907}
2. `4` divides `q₀ d`, as `4` divides `18480`, which divides `q₀`; and `W = x^(ε/6)` tends to infinity with `x`. {lean lines 908-910}
3. So for all large integers `x` at once: `W` is a large scale for `log x` with exponent `ν`; the prime windows hold at `W`, since `W` tends to infinity, for `L = q₀ d`, which is nonzero, and `A = ν + 7`; and admissible data at `x` and `W` are fields of data (1.3.215). {lean lines 911-912}
4. Fix such an `x`. The large scale and the windows give admissible data at `x` and `W` (1.3.216). {lean lines 913-914}
5. They are the fields of some `D` with `W − 1 ≤ log x₁` and `x^ε ≤ log b ≤ x^ε + 1`, so `D` has the `m`, `r`, `b` and `s` of the admissible data. {lean lines 915-919}
6. `b` is the least multiple of `q₁ x₁` above `exp(x^ε)`, as `x₁ = ⌊exp W⌋` and `W⁶ = x^ε`. So `D` has every listed property. {lean lines 920-923}

## About this proof
This theorem constructs the data that the reduction works with, at every large integer `x`. It fixes the scales and ranks explicitly from `x` and `ε`: `W = x^(ε/6)`, `x₁ = ⌊exp W⌋`, `log b` within `1` of `W⁶ = x^ε`, `m` the least power of `2` above `√x` and `r` the least power of `3` above `x⁵`. Through `2^s = m^22`, the choice of `m` also fixes the field `E` and the order `q₁`. The proof itself only assembles three statements that each hold for all large `x`: a scale large enough for the inequalities of the construction, primes with prescribed residues in short windows of logarithms, and the passage from admissible data to a term of `Data P`. The work is in those. 1.3.216 finds the `b`-places and, in the windows, the primes `p₀`, `p₁` and the level `N`. In this proof `4 ∣ q₀ d` is used only as the window lemma's hypothesis. 1.3.215 builds the term from the admissible data. Its user (1.4.62) takes from it only the integer scale and the bounds on `log x₁` and `log b`.

## Not opened
- The proofs of 1.3.215 and of the prime-window lemma, and those of 1.3.206 and 1.3.216 beyond what is said above.
- The definitions of the `b`-places, the class number, the constant of `q₀` and `d`, and the conditions on sizes and residues in the admissible data, beyond the words above.
