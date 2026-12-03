## What this proof uses
- Standing assumptions: admissible data `D` (1.3.59) for parameters `P` (1.3.1), with `K = ℚ(√−d)` for the prime `d`, the CM field `E` and its places `τ`, `k = r + 1 − m` (1.3.69), with `m` the number of lifts and `r` the rank of the target, and `M = p₀ p₁` (1.3.80); a prime `p` with a homomorphism `ι_p : ℂ → ℂ_p`; and `v` the `p`-adic valuation. {lean New.Data.leastValLE_twelve_localPrimeSumTotal_of_le} {lean New.Data} {lean New.Parameters} {lean New.Data.k} {lean New.Data.M} {lean New.PadicPlace}
- The hypotheses: a degree `l`, one number `l_τ` at each place `τ`, near the weights (2.5.147); a family `w` of elements of `E`, indexed by a finite set `J`, with multiplicities `c`, a tight frame of length `M`; an index `i₀` with `‖μ_(i₀ τ)‖ = 1` at every place `τ`; and `p ≤ k` a prime that does not split in `K`, that is `χ_K(p) ≠ 1`. {lean New.Data.IsNearWeights} {lean New.IsTightFrame}
- Near the weights (2.5.147): `κ(τ) ≤ l_τ ≤ κ(τ) + x^42` at every place `τ`, where `κ` is the weight of the data and `x` its first scale. {lean New.Data.IsNearWeights}
- The forms (2.5.131): `μ_(i τ) = ι_p(periodFactor · conj(τ(w_i)))`. {lean New.Parameters.resolutionForms}
- The least valuation (2.5.38): `val_n(ν) ≤ ρ` means that some `n` integral series `H_1, …, H_n` in the `y(μ_i z)` and some degrees `α_1, …, α_n` with sum `ν` have `p^(−ρ) ≤ ∏_s ‖coeff_(α_s)(H_s Θ)‖`, where `Θ = ∏_i θ(μ_i z)^(c_i)` is the theta product of the curve `ℂ / Ω₀ 𝒪_K` (2.4.1). {lean New.CMLattice.LeastValLE} {lean New.Parameters.cmCurve}
- The prediction (3.5.2, 2.5.106, 2.5.105, 1.3.62): `S_p`, the total of the prime sums; and `B_τ = (l⁻ + 1) ⋯ (l⁻ + n♯)`, the product of the `n♯ = ⌈6 b / k⌉` integers after `l⁻ = (l_τ − n♯)₊`, with `b` the weight at the `b`-places. {lean New.Data.localPrimeSumTotal} {lean New.Data.lossProduct} {lean New.Data.lossFactorCount} {lean New.Data.b}
- The rate and the counts: `γ_p` is `0`, `p / (p² − 1)` or `1 / (2p − 2)` for `p` split, inert or ramified in `K`; `f` is the number of infinite places of `E`; `|ν|` is the total degree, and `v(ν!) = Σ_τ v(ν_τ!)`. {lean New.gammaPrime} {lean New.Data.f}
- Near pairs (2.5.91): `(τ, e₁)` is a near pair when `e₁` lies in `I_p` (odd if `p` is inert in `K`, any positive number if `p = d`), `2e₁ < l₀` (1.3.4), and `τ` and its partner `τ⁺ = −p^(e₁) τ` (2.3.80) both lie among the `b`-places. {lean New.Data.IsNearPair} {lean New.l₀} {lean New.positivePartnerExponents} {lean New.Parameters.partner}
- The degrees of the couplings (2.5.58, 2.5.59): for exponents `e_τ` and counts `j_τ` on a set `Φ₀` of places, `ν′` is the degree of `∏_(τ∈Φ₀) z_τ^(p^(e_τ) j_τ)` and `ν″` that of `∏_(τ∈Φ₀) z_(τ⁺)^(j_τ)`, with `τ⁺` the partner of `τ` for `e_τ`. {lean New.powerDegree} {lean New.partnerDegree}
- Not split (1.3.15): a prime `p` with `χ_K(p) ≠ 1` is at least `13`. {lean New.Parameters.thirteen_le_of_chiK_ne_one}
- One exponent (2.5.99): for a prime `p ≤ k` that does not split in `K`, two near pairs `(τ, e₁)` and `(τ, e₂)` with the same start have `e₁ = e₂`. {lean New.Data.IsNearPair.exponent_unique}
- The couplings fit (2.5.155): for `p ≤ k` not split in `K`, `l` near the weights, a near pair `(τ, e_τ)` at each `τ ∈ Φ₀` and `j_τ = ⌊l_τ / p^(e_τ)⌋`, the degrees satisfy `ν′ + ν″ ≤ l`. {lean New.Data.powerDegree_add_partnerDegree_le_of_isNearPair}
- Six coupled copies (2.5.161): for `2 < p ≤ k` not split in `K`, a tight frame `w` of length `M` and a near pair `(τ, e_τ)` at each `τ ∈ Φ₀`, any counts `j_τ` give `val₆(ν′ + ν″) ≤ γ_p |ν′ + ν″| − Σ_(τ∈Φ₀) j_τ − v(ν′!) − v(ν″!)`. {lean New.Data.leastValLE_six_of_isNearPair}
- Unit coefficients (2.5.54): if the form `μ_(i₀)` has unit coefficients, then `val₆(ν) ≤ γ_p |ν| − v(ν!)` for every degree `ν`. {lean New.CMLattice.leastValLE_of_unit_coefficients}
- Adding copies (2.5.43): if `val_n(ν₁) ≤ ρ₁` and `val_(n′)(ν₂) ≤ ρ₂`, then `val_(n+n′)(ν₁ + ν₂) ≤ ρ₁ + ρ₂`. {lean New.CMLattice.LeastValLE.add}
- Legendre's errors (2.5.152): for a prime `p ≥ 3` and `l = ν′ + ν″ + η` near the weights, `v(l!) ≤ v(ν′!) + v(ν″!) + v(η!) + 3 f (log b + 2)`. {lean New.Data.sum_padicValNat_factorial_le_add}
- The comparison (2.5.153): for a prime `p ≤ k`, `l` near the weights, and exponents `e_τ` and counts `j_τ` at every place, if every near pair `(τ, e₁)` has `e₁ = e_τ` and `j_τ = ⌊l_τ / p^(e₁)⌋`, then `γ_p |l| − Σ_τ j_τ + 3 f (log b + 2) ≤ S_p + Σ_τ v(B_τ)`. {lean New.Data.gammaPrime_mul_degree_sub_le_localPrimeSumTotal_add}
- A larger bound (2.5.41): if `val_n(ν) ≤ ρ` and `ρ ≤ ρ′`, then `val_n(ν) ≤ ρ′`. {lean New.CMLattice.LeastValLE.mono}

## Proof
1. As `p` does not split in `K`, `p ≥ 13` (1.3.15). {lean lines 628-629}
2. Let `Φ₀` be the places that start a near pair, `e_τ` the exponent of one, `j_τ = ⌊l_τ / p^(e_τ)⌋` on `Φ₀` and `j_τ = 0` elsewhere, and `|j| = Σ_τ j_τ`. By 2.5.99 every near pair `(τ, e₁)` has `e₁ = e_τ`, so `j_τ = ⌊l_τ / p^(e₁)⌋`. {lean lines 630-641}
3. Let `ν′`, `ν″` be the degrees of the couplings `z_τ^(p^(e_τ)) z_(τ⁺)`, each used `j_τ` times. Their sum is at most `l` (2.5.155), so `l = ν′ + ν″ + η` for a degree `η`. {lean lines 642-645}
4. Six coupled copies (2.5.161, as `p > 2`) give `val₆(ν′ + ν″) ≤ γ_p |ν′ + ν″| − Σ_(τ∈Φ₀) j_τ − v(ν′!) − v(ν″!)`. {lean lines 646-650}
5. Six copies with unit coefficients (2.5.54) give `val₆(η) ≤ γ_p |η| − v(η!)`. As `j` vanishes off `Φ₀`, `Σ_(τ∈Φ₀) j_τ = |j|`, and adding (2.5.43) gives `val₁₂(l) ≤ γ_p |l| − |j| − v(ν′!) − v(ν″!) − v(η!)`. {lean lines 651-659}
6. Legendre's errors (2.5.152, as `p ≥ 3`) give `v(l!) ≤ v(ν′!) + v(ν″!) + v(η!) + 3 f (log b + 2)`. {lean lines 660-662}
7. Step 2 supplies the comparison (2.5.153): `γ_p |l| − |j| + 3 f (log b + 2) ≤ S_p + Σ_τ v(B_τ)`. With steps 5 and 6 this gives `val₁₂(l) ≤ S_p + Σ_τ v(B_τ) − v(l!)` (2.5.41). {lean lines 663-667}

## About this proof
This is the case of non-split primes `p ≤ k` in the valuation bound `v(l!) + val₁₂(l) ≤ S_p + 2 Σ_τ v(B_τ)` of its user (2.5.163), here with one `Σ_τ v(B_τ)`. The twelve copies are split in two. The first six carry the couplings `z_τ^(p^(e_τ)) z_(τ⁺)` of the near pairs, each used `⌊l_τ / p^(e_τ)⌋` times, and gain `1` below the rate `γ_p` for each use. The other six carry the rest `η` of the degree at the rate `γ_p`; this is where the form with unit coefficients is needed. Splitting `l!` into `ν′! ν″! η!` costs at most `3 f (log b + 2)`, and the comparison lemma shows that the rate, less the gains, plus this cost, stays within the prediction `S_p + Σ_τ v(B_τ)`.

## Not opened
- The proofs of the cited lemmas: one exponent, the couplings fit, six coupled copies, unit coefficients, adding copies, Legendre's errors and the comparison.
- The definitions of a tight frame, the integral series, the theta product, the prime sums, `I_p` beyond the inert case, `l₀`, the `b`-places and `periodFactor`, beyond the words above.
