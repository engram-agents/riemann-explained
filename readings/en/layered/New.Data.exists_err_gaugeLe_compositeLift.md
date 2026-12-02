## What this proof uses
- Standing assumptions: admissible data `D` for parameters `P`, with the level `N`, the second cut-off `x₁`, the prime `d` and `K = ℚ(√−d)`; `dim` is the dimension of the space of source forms.
- The data's scales: integer scales `x`, `x₁`, `b` with `x^(10⁶) ≤ x₁` and `x₁^(10⁶) ≤ b`; `a = x b`; `m`, the number of theta lifts in a chain, a power of two in `[√x, 2√x]`; `f`, the number of infinite places of the field `E` of the data. {lean New.Data}
- The stages: source forms live on the space `X_0`, and the composite lift ends on the space `Y_m`; `π` is the integer of `E` with `π π̄ = N`, and `w ∣ π` runs over its prime divisors.
- The divisibility at one prime: at each prime `p` and each embedding `ι` of `ℂ` in `ℂ_p`, with `err(p)` the allowed loss (below), there are `l ≤ err(p) · dim` and a module `S` of source forms whose integral members have index dividing `p^l` in the integral source forms, such that the composite lift of every ramified source form in `S` has valuation at least `gain(p) − err(p)`. {lean New.Data.exists_colengthDvd_gaugeLe_compositeLift}
- Its range: every twist `ϑ` whose modulus has norm `N(ϑ)` prime to `p`, and every chain datum `Ψ` for `ϑ`. {lean New.Data.exists_colengthDvd_gaugeLe_compositeLift}
- The allowed loss, written `err(p)`: it is `2 · loss(p)` for a non-split prime `p < x₁`, else `2mfb` if `p` is the level `N`, and `0` otherwise. {lean New.Data.allowedLoss}
- The small non-split primes: the primes `p < x₁` with `(p/d) ≠ 1`, that is, the primes below `x₁` that do not split in `K`. {lean New.Data.smallNonsplitPrimes}
- The allowed loss is never negative. {lean New.Data.allowedLoss_nonneg}
- Its sum: over every finite set `U` of natural numbers, `Σ_{p ∈ U} err(p) log p ≤ f a log³ b`. {lean New.Data.sum_allowedLoss_mul_log_le}
- The unit of loss: `f a log³ b`. {lean New.Data.errorUnit}
- The character: `χ_K(n) = (n/d)`, the Legendre symbol modulo the prime `d`. {lean New.chiK}
- Colength: the colength of `N'` in `M` divides `z` when every finite family of vectors of `M` is carried into `N'` by a square matrix whose determinant divides `z`; no inclusion is needed. {lean New.ColengthDvd}
- Colength pulls back: if a linear map `h` has `h(M') ⊆ M`, and every `v ∈ M'` with `h(v) ∈ N'` lies in `N''`, then a colength bound for `N'` in `M` holds for `N''` in `M'`. {lean New.ColengthDvd.comap}
- The ring `O_ι`: the complex numbers whose image under `ι : ℂ → ℂ_p` has absolute value at most `1`. {lean New.embValRing}
- Source forms: algebraic forms on `X_0` of the given weight, fixed by the level of stage `0`. {lean New.Data.SourceForm}
- Integral source forms: the source forms of gauge at most `1`. {lean New.Data.integralSourceForms}
- Ramified source forms: those for which, at each `w ∣ π`, the translates by the powers `z_w^i`, `0 ≤ i < N − 1`, of the chosen scaling `z_w` sum to `0`. {lean New.Data.ramifiedSourceForms}
- Gauge bounds: a form is bounded by `c` at `δ` if, for every `g`, the gauge of its value at `g` is at most `c` at `g δ`; a bound `p^{−t}` at `1` is a valuation at least `t`. {lean New.GaugeLe}
- The gain: `gain(p) = m (Σ_τ s_p(a, τ) + k F(p))`, the sum over the a-places `τ`. {lean New.Data.gain}
- The composite lift: the chain of double lifts with the glued tensor of `Ψ` as data, followed by the restriction of forms from `X_m` to `Y_m`. {lean New.Data.compositeLift}
- Chain data: `Ψ` is a chain datum for `ϑ` if it is a character of weight `0` whose tame part is non-trivial exactly at the places of `ϑ`'s set `Q`, with conditions on its translations and values. {lean New.Data.IsChainDatum}

## Proof
1. The errors are the allowed losses `err(p)`. Clause (a) is that the allowed loss is never negative, and clause (c) is its sum bound. {lean lines 510-512}
2. Clause (b): if `p ≠ N` and `p` is split or `p ≥ x₁`, then `p` is not a small non-split prime, so by its definition the allowed loss at `p` is `0`. {lean lines 513-516}
3. Clause (d), at a prime `p` and an embedding `ι` of `ℂ` in `ℂ_p`: take `l` and `S` from the divisibility at one prime, and replace `S` by its intersection with the integral ramified source forms `M`. {lean lines 517-521}
4. The colength of that intersection in `M` still divides `p^l`, by pulling back along the identity; each of its members is ramified and lies in `S`, so its composite lift keeps the valuation bound. {lean lines 522-526}

## About this proof
This theorem states the divisibility of the composite lift at all primes at once, with one family of errors `err(p)`, the allowed losses. At every prime `p` and every embedding `ι` of `ℂ` in `ℂ_p` it gives a module of integral ramified source forms over `O_ι`, of index dividing `p^l` with `l ≤ err(p) · dim`, on which the composite lift is divisible by `p` to at least `gain(p) − err(p)`, for every twist whose modulus has norm prime to `p` and every chain datum (d). The errors are not negative (a), vanish at every `p` other than the level `N` that is split or at least `x₁` (b), and satisfy `Σ err(p) log p ≤ f a log³ b` over every finite set of natural numbers (c). The proof takes the allowed losses as the errors, checks from their definition that they vanish where (b) says, and intersects the module of the divisibility at one prime (3.4.256) with the integral ramified source forms; its users are the divisibility error (1.4.30) and four lemmas about it (1.4.31-1.4.34).

## Not opened
- The proof of the divisibility at one prime (3.4.256), which has its own reading.
- The proofs that the allowed loss is not negative and of its sum bound.
- The definitions of `loss(p)`, of the local prime sums in the gain, of the double lifts and of the conditions on chain data beyond the words above.
