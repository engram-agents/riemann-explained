## What this proof uses
- Standing assumptions: a finite index set `n`, signs `ε : n → {±1}`, an integer vector `l` with distinct entries, an integer weight `w` whose order is opposite to that of `l` (`w_j < w_i` gives `l_i < l_j`), and a real `δ`. {lean New.DiscreteSeries.exists_weightMinors_conj_reducedExp_eq_cexp}
- The group and its algebra: `K = maxCompactU ε` is the subgroup of unitary matrices of `U(diag ε)`; an element of `U(diag ε)` lies in `K` exactly when it is block diagonal for the signs `ε`. `Z` lies in the Lie algebra of `U(diag ε)` with Frobenius norm `‖Z‖ ≤ δ ≤ 1/20`. {lean New.maxCompactU} {lean New.mem_maxCompactU} {lean New.unitaryLie}
- The reduced exponential: `ĝ = reducedExp ε l Z = exp(−u) exp(Z) exp(−v)`, with `u` and `v` the strictly lower and strictly upper triangular parts, in the order of decreasing `l`, of the block diagonal part of `Z` (its entries `Z_{ij}` with `ε_i = ε_j`). {lean New.DiscreteSeries.reducedExp}
- Minors: for a set `S` of indices, the principal minor of a matrix on `S`; `weightMinors w g` is the product over all integers `s` of the principal minor of `g` on `{i | s ≤ w_i}`, the factors with `s ≤ 0` divided by `det g`. {lean New.principalMinor} {lean New.weightMinors}
- Projections and the form: `P_s` is the coordinate projection onto `{i | s ≤ w_i}`; `diag w` is the diagonal matrix of `w`; `Q_w(X) = Σ_{i,j} |w_i − w_j| |X_{ij}|²`. {lean New.DiscreteSeries.coordProj} {lean New.DiscreteSeries.intDiagonal} {lean New.DiscreteSeries.gapWeightedNormSq}
- Unitary and determinant (8.1.202, 8.1.173): an element `k` of `K` has `kᴴ k = 1`, and `det ĝ = exp(tr Z)`, as `u` and `v` have trace `0`. {lean New.DiscreteSeries.maxCompactU_conjTranspose_mul_self} {lean New.DiscreteSeries.det_reducedExp}
- One minor (8.1.195): for a set `S` on which `l` is smaller than on the other indices, `Z` as above and `k` unitary and block diagonal, the principal minor on `S` of `kᴴ ĝ k` is `exp(tr(P Z) + ‖[P, Z]‖²/4 + r)`, `P` the projection onto `S`, for some `r` with `|r| ≤ 10⁵ δ (‖[P, Z]‖² + ‖[P, k]‖²)`. {lean New.DiscreteSeries.exists_principalMinor_conj_reducedExp_eq_cexp}
- Minors by levels: for an invertible matrix `g` and integers `p ≤ w_i ≤ q`, `weightMinors w g = (det g)^p ∏_{p < s ≤ q}` of the principal minors of `g` on `{i | s ≤ w_i}`; with `L = Σ_j |w_j|`, every `w_i` lies in `[−L, L]`. {lean New.weightMinors_eq_det_zpow_mul_prod} {lean New.DiscreteSeries.neg_sum_abs_le_and_le_sum_abs}
- Sums over levels (8.1.200, 8.1.201): if every `w_i` lies in `[p, q]`, then `Σ_{p < s ≤ q} ‖[P_s, X]‖² = Q_w(X)` and `Σ_{p < s ≤ q} tr(P_s X) = tr(diag w · X) − p tr X`. {lean New.DiscreteSeries.sum_norm_lie_coordProj_sq} {lean New.DiscreteSeries.sum_trace_coordProj_mul}
- The conclusion: for every `k ∈ K`, `weightMinors w (kᴴ ĝ k) = exp(tr(diag w · Z) + Q_w(Z)/4 + r)` for some `r` with `|r| ≤ 10⁵ δ (Q_w(Z) + Q_w(k))`. {lean New.DiscreteSeries.exists_weightMinors_conj_reducedExp_eq_cexp}

## Proof
1. As `k` is unitary, `det(kᴴ ĝ k) = det ĝ = exp(tr Z)`. {lean lines 158-161}
2. For each integer `s`, `l` is smaller on `{i | s ≤ w_i}` than off it, as `w` is ordered opposite to `l`, and `k` is block diagonal. So by one minor, the minor there of `kᴴ ĝ k` is `exp(tr(P_s Z) + ‖[P_s, Z]‖²/4 + r_s)`, with `|r_s| ≤ 10⁵ δ (‖[P_s, Z]‖² + ‖[P_s, k]‖²)`. {lean lines 162-170}
3. With `L = Σ_j |w_j|`, every `w_i` lies in `[−L, L]`; take `r = Σ_{−L < s ≤ L} r_s`. {lean lines 171-173}
4. By minors by levels with `p = −L`, `weightMinors w (kᴴ ĝ k) = exp(−L tr Z)` times the product of the minors, which by the sums over levels is `exp(tr(diag w · Z) + L tr Z + Q_w(Z)/4 + r)`. The factors `exp(∓L tr Z)` cancel. {lean lines 174-183}
5. `|r| ≤ Σ_s |r_s| ≤ 10⁵ δ (Σ_s ‖[P_s, Z]‖² + Σ_s ‖[P_s, k]‖²)`, which is `10⁵ δ (Q_w(Z) + Q_w(k))` by the sums over levels. {lean lines 184-185}

## About this proof
This is the estimate for the whole product of principal minors at the `K`-conjugates `kᴴ ĝ k` of the reduced exponential `ĝ` of a small `Z`: there `weightMinors w` is `exp(tr(diag w · Z) + Q_w(Z)/4 + r)`, with an error `r` in the exponent of size at most `10⁵ δ (Q_w(Z) + Q_w(k))`. The product splits into the principal minors on the level sets `{i | s ≤ w_i}` and a power of the determinant. Each minor has its own estimate (8.1.195), which needs `l` smaller on the level set, and that is why the order of `w` must be opposite to that of `l`. Summed over the levels, the traces of the projections give `tr(diag w · Z)` up to `L tr Z`, which cancels against the determinant, and the commutator norms give `Q_w`. Its user is 8.1.207 (`exists_weightMinors_neg_paramAddRho_eq_cexp`).

## Not opened
- The proofs of 8.1.173, 8.1.195, 8.1.200-8.1.202 and of the two lemmas on minors by levels.
- The definitions of the Lie algebra, the Frobenius norm, the reduced exponential, principal minors, coordinate projections and commutators, beyond the words above.
