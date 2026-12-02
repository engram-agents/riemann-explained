## What this proof uses
- Standing assumptions: commutative rings `W` and `O`, with `W` local; a ring map `ι : W → O`; a number `k` and blocks `τ : {1, …, k} → ℕ`; the Levi group `L(W)` of the `g ∈ GL_k(W)` with `g_(ij) = 0` whenever `τ(i) ≠ τ(j)`; polynomials over `O` in the entries of a `k × k` matrix `X`, on which `g` acts by `X ↦ ι(g⁻¹) X ι(g)`. {lean New.Average.conjSubst}
- The hypotheses: `O` is a valuation domain of characteristic `0` in which the prime `p` is not a unit; natural numbers `f` and `D` with `D < p^f`; the residue field of `W` is finite with at least `D + k` elements; weights `ρ : {1, …, k} → ℤ` and a threshold `θ ∈ ℤ`.
- The conclusion (3.6.198): some linear form `I` on these polynomials is an average for `τ`, `ι`, `ρ`, `θ`, the constant `c = p^(k² f)` and the degree bound `D`. {lean New.Average.exists_isAverage}
- Averages (3.6.146): `I` is invariant under `L(W)`; `I` kills every bad monomial `α`, one whose row weight `Σ α(i, j) ρ(i)` exceeds `θ`; and for every ideal `J` and `ψ` of degree at most `D` whose conjugates under `L(W)` all have their bad coefficients in `J`, `I(ψ) − c ψ(1) ∈ J`, where `ψ(1)` is the value of `ψ` at the identity matrix. {lean New.Average.IsAverage} {lean New.Average.evalAtOne}
- Adjoint weights (3.6.134, 3.6.137): there are `η_γ ∈ O`, one for each monomial `γ` in the `k²` entries, with `p^(k² f) = multinomial(γ) η_γ` when the degree of `γ` is below `p^f`, such that for every `k² × k²` matrix `A` over `O`, substituting `A` and its transpose `Aᵀ` are adjoint for the form in which distinct monomials are orthogonal and `⟨γ, γ⟩ = η_γ`. {lean New.Average.exists_isAdjointWeight} {lean New.Average.IsAdjointWeight}
- The operator (3.6.155): `ψ♯_m` is the matrix on the `m`-th tensor power `U_m` of `O^k` with entry at `(i, j)` equal to `η_γ` times the coefficient in `ψ` of `γ = Π_l X(j_l, i_l)` if each `τ(i_l) = τ(j_l)`, and `0` otherwise. {lean New.Average.dualOperator}
- The parts (3.6.157, 3.6.186, 3.6.188, 3.6.189): `U₊ ⊆ U_m` is generated under the Schur algebra by the basis tensors `j` with `Σ_l ρ(j_l) > θ`; for `m + k` at most the size of the residue field, the part of degree `m` is the trace of `ψ♯_m` on `U_m` minus its trace on `U₊`. {lean New.Average.largeWeightSubmodule} {lean New.Average.largeWeightTrace} {lean New.Average.averagePart} {lean New.Average.averagePart_apply}
- Invariance (3.6.190): if `m + k` is at most the size of the residue field and `η` is adjoint, each part is invariant under `L(W)`. {lean New.Average.averagePart_conjSubst}
- Bad monomials (3.6.195): under the same size bound, with `O` a valuation domain, each part vanishes on a bad monomial, as its `ψ♯_m` has image in `U₊`. {lean New.Average.averagePart_monomial_eq_zero_of_lt}
- The trace on `U₊` (3.6.196): with `η` adjoint, the size bound and `O` a valuation domain, if all conjugates of `ψ` under `L(W)` have their bad coefficients in `J`, the trace of `ψ♯_m` on `U₊` lies in `J`. {lean New.Average.largeWeightTrace_mem}
- The sum of traces (3.6.197): if `c = multinomial(α) η_α` for every monomial `α` of degree at most `D`, and `ψ` has degree at most `D`, the traces of `ψ♯_m` on `U_m`, `m ≤ D`, add up to `c ψ(1)`. {lean New.Average.sum_trace_dualOperator}

## Proof
1. Choose adjoint weights `η` for the `k²` entries, with `p^(k² f) = multinomial(γ) η_γ` in degree below `p^f`. {lean lines 952-955}
2. So `p^(k² f) = multinomial(α) η_α` for every monomial `α` of degree at most `D`, as `D < p^f`. {lean lines 956-958}
3. Each `m ≤ D` has `m + k` at most the size of the residue field. {lean lines 959-959}
4. Let `I` be the sum of the parts of degrees `m ≤ D`; it remains to check the three properties of an average. {lean lines 960-961}
5. `I` is invariant under `L(W)`, as each part is (3.6.190). {lean lines 962-962}
6. `I` kills each bad monomial, as each part does (3.6.195). {lean lines 963-963}
7. For `J` and `ψ` as in the third property, the sum of traces (3.6.197) with step 2 and 3.6.189 makes `I(ψ) − p^(k² f) ψ(1)` equal to minus the sum of the traces on `U₊`, and each such trace lies in `J` (3.6.196). {lean lines 964-969}

## About this proof
This is where the average is assembled from its degree parts. Each part is a difference of two traces of the operator `ψ♯_m`: on the whole tensor power, and on the piece `U₊` that the large weights generate. The two traces have different jobs. The trace on `U₊` is what lies in `J` when the conjugates of `ψ` have bad coefficients in `J`. The trace on the whole power, summed over degrees `m ≤ D`, is exactly `c ψ(1)` for `ψ` of degree at most `D`, because the weights `η` were chosen to cancel the multinomial coefficients. A small case shows the cancellation: for `k = 1` every multinomial is `1`, so `η` of `X^m` is `p^f` for `m < p^f`, and for `ψ = 2 + 3X` and `D ≥ 1` the traces in degrees `0` and `1` are `2 p^f` and `3 p^f`, higher degrees give `0`, and the sum is `p^f ψ(1) = 5 p^f`. The bound `D < p^f` puts every degree up to `D` in the range where 3.6.137 gives the weights, and the size of the residue field is used only inside the parts. Its user is 3.6.342, the average in the defect conditions.

## Not opened
- The proofs of 3.6.137, 3.6.190, 3.6.195, 3.6.196 and 3.6.197.
- The definitions of the Schur algebra, its action on `U₊`, and the multinomial coefficients, beyond the words above.
