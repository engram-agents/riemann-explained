## What this proof uses
- Standing assumptions: admissible data `D` (1.3.59) for parameters `P` (1.3.1), with `K = ℚ(√−d)` for the prime `d`, the CM field `E` and its places `τ`, `k = r + 1 − m` (1.3.69), with `m` the number of lifts and `r` the rank of the target; and `M = p₀ p₁` (1.3.80); a prime `p` with a homomorphism `ι_p : ℂ → ℂ_p`; and `v` the `p`-adic valuation. {lean New.Data} {lean New.Parameters} {lean New.Data.k} {lean New.Data.M} {lean New.PadicPlace}
- The hypotheses: a degree `l`, one number `l_τ` at each place `τ`, near the weights (2.5.147); a family `w` of elements of `E`, indexed by a finite set `J`, with multiplicities `c`, a tight frame of length `M`; and an index `i₀` at which the form `μ_(i₀)` has unit coefficients: `‖μ_(i₀ τ)‖ = 1` at every place `τ`. {lean New.Data.IsNearWeights} {lean New.IsTightFrame}
- The conclusion (2.5.163): `val₁₂(l) ≤ S_p + 2 Σ_τ v(B_τ) − Σ_τ v(l_τ!)`, that is, `v(l!) + val₁₂(l) ≤ S_p + 2 Σ_τ v(B_τ)` with `l! = ∏_τ l_τ!`, as `v` turns products into sums. {lean New.Data.leastValLE_twelve}
- Near the weights (2.5.147): `κ(τ) ≤ l_τ ≤ κ(τ) + x^42` at every place `τ`. {lean New.Data.IsNearWeights}
- A tight frame: each `w_i` lies in the lattice `E ∩ αÔ`, with `α` the idele of the Weil data, and `Σ_i c_i σ(w_i) conj(τ(w_i))` is `M` if `σ = τ` and `0` otherwise, for all infinite places `σ`, `τ` of `E`, read through the CM type. {lean New.IsTightFrame}
- The forms (2.5.131): `μ_(i τ) = ι_p(periodFactor · conj(τ(w_i)))`. {lean New.Parameters.resolutionForms}
- The least valuation (2.5.38): `val_n(ν) ≤ ρ` means that some `n` integral series `H_1, …, H_n` in the `y(μ_j z)` and some degrees `γ_1, …, γ_n` with sum `ν` have `p^(−ρ) ≤ ∏_s ‖coeff_(γ_s)(H_s Θ)‖`, where `Θ = ∏_j θ(μ_j z)^(c_j)` is the theta product of the curve `ℂ / Ω₀ 𝒪_K` (2.4.1). {lean New.CMLattice.LeastValLE} {lean New.Parameters.cmCurve}
- The numbers (3.5.2, 2.5.106, 2.5.105, 1.3.62): `S_p = Σ_σ s_p(κ(σ), σ)`, the total of the prime sums; `B_τ = (l⁻ + 1) ⋯ (l⁻ + n♯)`, the product of the `n♯ = ⌈6 b / k⌉` integers after `l⁻ = (l_τ − n♯)₊`, with `b` the weight at the `b`-places. {lean New.Data.localPrimeSumTotal} {lean New.Data.lossProduct} {lean New.Data.lossFactorCount}
- A larger bound (2.5.41): if `val_n(ν) ≤ ρ` and `ρ ≤ ρ′`, then `val_n(ν) ≤ ρ′`. {lean New.CMLattice.LeastValLE.mono}
- Split primes (2.5.158): if `p` splits in `K` and `μ_(i₀)` has unit coefficients, then `val₁₂(l) ≤ S_p − Σ_τ v(l_τ!)` for every degree `l`. {lean New.Data.leastValLE_twelve_of_split}
- Inert primes above `k` (2.5.159): if `l` is near the weights, `w` is a tight frame of length `M`, `p` is inert in `K` and `k < p`, then `val₁₂(l) ≤ S_p + 2 Σ_τ v(B_τ) − Σ_τ v(l_τ!)`. {lean New.Data.leastValLE_twelve_of_lt}
- Non-split primes up to `k` (2.5.162): if `l` is near the weights, `w` is a tight frame of length `M`, `μ_(i₀)` has unit coefficients, `p` does not split in `K` and `p ≤ k`, then `val₁₂(l) ≤ S_p + Σ_τ v(B_τ) − Σ_τ v(l_τ!)`. {lean New.Data.leastValLE_twelve_localPrimeSumTotal_of_le}
- Sizes (1.3.144): if natural numbers `A ≤ exp u` and `exp u′ ≤ A′` with `u < u′`, then `A ≤ A′`; with the size bounds of the data it gives `d ≤ k`. {lean New.Data.nat_le_of_hasLogBound}
- The character (2.5.160): for a prime `p ≠ d`, `χ_K(p) = (p / d)` is `−1` unless it is `1`. {lean New.chiK_eq_neg_one_of_ne}

## Proof
1. Each `v(B_τ)` is at least `0`, so `Σ_τ v(B_τ) ≥ 0`. {lean lines 679-679}
2. If `p` splits in `K`, the split case (2.5.158) gives `val₁₂(l) ≤ S_p − Σ_τ v(l_τ!)`, which is at most the claimed bound by step 1 (2.5.41). {lean lines 680-681}
3. Otherwise, if `k < p`: as `d ≤ k` (1.3.144), `p > d`, so `p` is inert (2.5.160), and the claim is the case of inert primes above `k` (2.5.159). {lean lines 682-685}
4. Otherwise `p ≤ k`, and the case of non-split primes up to `k` (2.5.162) gives `S_p + Σ_τ v(B_τ) − Σ_τ v(l_τ!)`, which is at most the claimed bound by step 1 (2.5.41). {lean lines 686-686}

## About this proof
This is the valuation bound `v(l!) + val₁₂(l) ≤ S_p + 2 Σ_τ v(B_τ)` at every prime `p`, for a degree near the weights, along a tight frame of length `M` with one form of unit coefficients. The proof only sorts the prime into three cases, each proved beside it: split primes, where `S_p` is `0` and the bound needs neither the frame nor the weights; inert primes above `k`; and non-split primes up to `k`, whose bound has only one `Σ_τ v(B_τ)`. The extra `Σ_τ v(B_τ) ≥ 0` lets the first and third cases fit the common bound. Its user is sharpness (2.5.178).

## Not opened
- The proofs of the three cases (2.5.158, 2.5.159, 2.5.162) and of the size bound `d ≤ k` (1.3.144).
- The definitions of the theta product, the integral series, the prime sums `s_p`, the weights and `periodFactor`, beyond the words above.
