## What this proof uses
- Standing assumptions: a finite index set `n` with `#n` elements, signs `ε : n → {±1}`, and a parameter `l = 2λ` for `U(diag ε)` with gap `h`: the entries of `λ` are distinct and lie in `(#n − 1)/2 + ℤ`, and those with different signs are at least `h` apart. {lean New.DiscreteSeries.exists_weightMinors_neg_paramAddRho_eq_cexp} {lean New.HCParam.HasGap}
- Weights: `λ^ρ = paramAddRho l = λ + ρ` and `μ = l.lowestKType = λ + ρ − 2ρ_c`, with `ρ` and `ρ_c` the half sums of the roots and of the compact roots (`ε i = ε j`) that are positive for `l`. {lean New.paramAddRho} {lean New.HCParam.lowestKType}
- The quadratic form (8.1.198, 8.1.199): for an integer weight `w` and a matrix `X`, `Q_w(X) = Σ_{i,j} |w_i − w_j| |X_{ij}|²`, which is at least `0`. {lean New.DiscreteSeries.gapWeightedNormSq} {lean New.DiscreteSeries.gapWeightedNormSq_nonneg}
- Traces against a weight: `diag w` is the diagonal matrix with entries `w_i` (`intDiagonal`), so `tr(diag w · Z) = Σ_i w_i Z_{ii}`. {lean New.DiscreteSeries.intDiagonal}
- The group and its algebra: `K = maxCompactU ε` is the subgroup of the unitary matrices in `U(diag ε)`, and `Z` lies in the Lie algebra of `U(diag ε)`, the complex matrices with `Zᴴ diag ε + diag ε Z = 0`. {lean New.maxCompactU} {lean New.unitaryLie}
- The reduced exponential: `ĝ = reducedExp ε l Z = exp(−u) exp(Z) exp(−v)`, with `u` and `v` the strictly lower and strictly upper triangular parts, in the order of decreasing `l`, of the block diagonal part of `Z` (the entries `Z_{ij}` with `ε i = ε j`). {lean New.DiscreteSeries.reducedExp}
- Principal minors (`weightMinors`): `weightMinors w g` is the product over all integers `s` of the principal minor of `g` on `{i | s ≤ w_i}`, the factors with `s ≤ 0` divided by `det g`. {lean New.weightMinors}
- The order of `λ^ρ` (`paramAddRho_lt_iff`): for `l` with a gap, `λ^ρ_i < λ^ρ_j` exactly when `l_i < l_j`. {lean New.HCParam.HasGap.paramAddRho_lt_iff}
- The minors near `K` (8.1.204): if `l` has distinct entries, the order of `w` is opposite to that of `l`, `Z` lies in the Lie algebra with Frobenius norm `‖Z‖ ≤ δ ≤ 1/20` and `k ∈ K`, then `weightMinors w (kᴴ ĝ k) = exp(tr(diag w · Z) + Q_w(Z)/4 + r₀)` for some `r₀` with `|r₀| ≤ 10⁵ δ (Q_w(Z) + Q_w(k))`. {lean New.DiscreteSeries.exists_weightMinors_conj_reducedExp_eq_cexp}
- The two traces (8.1.205): `|tr(diag λ^ρ · Z) − tr(diag μ · Z)| ≤ #n² ‖Z‖`, as `λ^ρ − μ = 2ρ_c` has entries at most `#n` in modulus. {lean New.DiscreteSeries.norm_trace_paramAddRho_sub_trace_lowestKType_le}
- The two forms at `k` (8.1.206): for `k ∈ K`, `Q_{−λ^ρ}(k) ≤ Q_μ(k) + 2 #n²`. {lean New.DiscreteSeries.gapWeightedNormSq_neg_paramAddRho_le}
- The conclusion: if `l` has gap `h`, `Z` lies in the Lie algebra, `δ ≤ 1/20`, `‖Z‖ ≤ δ`, `q = Q_{−λ^ρ}(Z)/4` and `k ∈ K`, then `weightMinors (−λ^ρ) (kᴴ ĝ k) = exp(q − tr(diag μ · Z) − r)` for some `r` with `|r| ≤ 5 · 10⁵ δ (q + Q_μ(k) + #n²)`. {lean New.DiscreteSeries.exists_weightMinors_neg_paramAddRho_eq_cexp}

## Proof
1. The weight `−λ^ρ` has the order opposite to that of `l`: if `−λ^ρ_j < −λ^ρ_i`, then `λ^ρ_i < λ^ρ_j`, so `l_i < l_j` by the order of `λ^ρ`. {lean lines 239-240}
2. A gap makes the entries of `l` distinct, so 8.1.204 with `w = −λ^ρ` gives `r₀` with `weightMinors (−λ^ρ) (kᴴ ĝ k) = exp(tr(diag(−λ^ρ) · Z) + Q_{−λ^ρ}(Z)/4 + r₀)` and `|r₀| ≤ 10⁵ δ (Q_{−λ^ρ}(Z) + Q_{−λ^ρ}(k))`. {lean lines 241-242}
3. Take `r = tr(diag λ^ρ · Z) − tr(diag μ · Z) − r₀`. {lean lines 243-244}
4. As `tr(diag(−λ^ρ) · Z) = −tr(diag λ^ρ · Z)` and `Q_{−λ^ρ}(Z)/4 = q`, the exponent of step 2 is `q − tr(diag μ · Z) − r`. {lean lines 245-248}
5. `|r|` is at most `#n² δ + 10⁵ δ (4q + Q_μ(k) + 2 #n²)` by 8.1.205, `‖Z‖ ≤ δ`, step 2, `Q_{−λ^ρ}(Z) = 4q` and 8.1.206. As `δ`, `q`, `Q_μ(k)` and `#n²` are at least `0`, this is at most `5 · 10⁵ δ (q + Q_μ(k) + #n²)`. {lean lines 249-260}

## About this proof
This is the Gaussian shape of the denominator of Flensted-Jensen's integrand near `K`: at `kᴴ ĝ k`, the product of principal minors for the weight `−λ^ρ` is `exp(q − tr(diag μ · Z))`, up to an error `r` of size `δ (q + Q_μ(k) + #n²)`. The general estimate 8.1.204 applies to `w = −λ^ρ`, whose order is opposite to that of `l` because a gap orders `λ + ρ` as `l`. It gives the exponent `tr(diag(−λ^ρ) · Z) + q`. Trading `λ^ρ` for `μ` in the trace costs at most `#n² δ`, and trading `Q_{−λ^ρ}(k)` for `Q_μ(k)` at most `2 #n²` inside the error. Its user is 8.1.210 (`exists_norm_dsCoeff_div_cexp_sub_le`).

## Not opened
- The proofs of 8.1.204, 8.1.205, 8.1.206 and of the order of `λ^ρ`.
- The definitions of parameters and their gaps, the roots and `ρ`, `ρ_c`, the lowest `K`-type, the Lie algebra, the Frobenius norm, the reduced exponential and principal minors, beyond the words above.
