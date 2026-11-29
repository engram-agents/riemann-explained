## What this proof uses
- Standing assumptions: parameters `P` fixing the prime `d` of `K = ℚ(√−d)`; a level `s`, with field `E` and `f₀` infinite places; a prime `p` that does not split in `K`, with an embedding `ι_p : ℂ → ℂ_p`; the space of `n' × n` matrices over `E`, whose forms are sums of norms of coordinates; standard data `f` of level one on it; a `p`-integral number `c`.
- The series: `F` is the Taylor series in `ℂ_p` of the theta function of `f` at `c · jetScale · z`, where `jetScale = periodFactor · √(2π/√d) / Ω₀` with `Ω₀` the CM period. {lean New.Parameters.jetScale}
- Diagrams and fillings: `κ` gives the numbers of columns of each height of a diagram at each place, `i'` a standard filling of these diagrams by the rows, `y` integral matrices, `N` the number of rows and `B` the number of boxes in columns of height below `N`.
- The product of minors: `minorProd i' y` is the product, over the columns of height below `N`, of the minor of `z_τ y_τ` on the rows the filling puts in that column and the first `h` columns, `h` its height. {lean New.minorProd}
- The normal form at a non-split prime: for a standard hermitian space over `E` (all signs `+1`, adelic point the identity), `p` non-split, standard data `f` of level one and `p`-integral `c`, there are `ϖ` with `|ϖ| = p^(−ρ_p)` and integral `λ_(e,j)` with `F(ϖ z) = W · exp(ϖ^(p+1)/p · Σ_e Σ_j λ_(e,j) Γ_e^(p^j))`, `W` an integral series. Order: ∃ ϖ ∃ λ. {lean New.Parameters.exists_hasNormalForm_jetSeries}
- Its exponents and couplings: in the normal form `e` runs over the odd numbers (every `e` if `p = d`), `Γ_e = Σ z_(τ,i)^(p^e) z_(τ',i)` with `τ'` the place `τ` moved by `−p^e`, and `ρ_p = 1/(p² − 1)` if `p` is inert, `1/(2p − 2)` if `p = d` (the values for `d ≡ 7` modulo `8`, which the parameters give). {lean New.partnerExponents} {lean New.varpiValuation}
- The count: for `p` non-split, any `ϖ` with `|ϖ| = p^(−ρ_p)`, any series `F` with this normal form, every filling `i'` and integral `y`: the derivative of `F` at `0` along `minorProd i' y` has valuation at least the predicted divisibility `D(κ)` less `f₀ N³ (1 + log_p max(B, 1))`. {lean New.Parameters.norm_jet_minorProd_le_of_hasNormalForm}
- The predicted divisibility: `D(κ)` is `v(π_p)` times the sum, over the positive odd `e` (every `e ≥ 1` if `p = d`) and the places `τ`, of `(a_τ/p^e − a_τ' − a'_τ')⁺ + (l_τ/p^e − l_τ')⁺ − a'_τ/p^e`, with `τ' = −p^e τ`. Among the columns of height below `N`, `a_τ` counts those of height one at `τ`, `a'_τ` the others and `l_τ` their boxes. {lean New.predictedDivisibility}
- Its term at `p = d`: if `p = d`, half of `Σ_τ (min(a_τ, a_τ' + a'_τ') + a'_τ + min(l_τ, l_τ'))`, taken with `e = 0`, is subtracted from `D(κ)`. {lean New.predictedDivisibility}

## Proof
1. The matrix space is a standard hermitian space, so the normal form applies: `F` has the normal form with some `ϖ` of valuation `ρ_p` and integral `λ`. {lean lines 225-225} {ai}
   That the space of matrices is standard (`IsStd`) is not written in the proof; Lean finds it as an instance, and I did not open which one.
2. The count, applied to this `F`, gives the bound. {lean lines 226-226} {ai}
   The whole content is in the shape of the normal form: after the rescaling `z ↦ ϖ z`, the series is integral up to one exponential of couplings, and the only denominator is `ϖ^(p+1)/p`. The count reads off how divisible the jets along products of minors must be from how the couplings pair the place `τ` with its partner `−p^e τ`; that computation is not opened here.

## About this proof
Divisibility at non-split primes says that, at a prime `p` that does not split in `ℚ(√−d)`, the derivatives of a theta series of standard data along products of minors are divisible by at least the predicted amount `D`, a sum over the places and the positive odd exponents `e` (every `e ≥ 1` if `p = d`) of counts of columns and boxes in the columns of height below `N`, less an error `f₀ N³ (1 + log_p max(B, 1))`. Its one caller is the bound for one theta lift at a non-split prime, where it says how much the lift raises the `p`-adic gauge; I did not follow it further. The proof is two lines: a normal form for the Taylor series, an integral series times an exponential of couplings, and a count that turns that form into a lower bound for the valuation of each jet. The depth is in both.

## Not opened
- The proof of the normal form (the resolution of the theta series as a theta product times an integral series, and the rescaling).
- The proof of the count, and the definition of the predicted divisibility beyond the statement.
- Which instance makes the matrix space standard.
- How the caller uses the bound.
