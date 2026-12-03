## What this proof uses
- Standing assumptions: `E` a CM field with Weil data, `υ_E` its splitting Hecke character and `υ` the restriction to `[U(1)]`; hermitian spaces `A′`, `A`, `U₁`, `U₂` with index sets `n`, `n′`, `n₁`, `n₂`; `σ` ordering the indices of `W = U₁ ⊕ U₂` as `n` then `n′`; types `T′`, `T`, `T₁`, `T₂`; and, for `i ∈ I`, characters of `[U(1)]` and polynomials on the four pairs. {lean New.Exchange.equivariant_and_exists_sum_eq_of_areMatched} {lean New.AutChar}
- A square (5.3.236): the pairs `(U₁, A)`, `(U₂, A)`, `(A′, U₁)`, `(A′, U₂)`, with characters `(α₁, γ₁)`, `(α₂, γ₂)`, `(γ′₁, α′₁)`, `(γ′₂, α′₂)` at `i`, are edges `T₁ → T`, `T̄₂ → T̄`, `T̄′ → T̄₁`, `T′ → T₂`, a bar being conjugation; `|n′| = |n| + 2h`, with sign bounds; `ν_i` is tame of weight `μ` for `(𝔪_i, χ_i)`. {lean New.Exchange.IsSquare} {lean New.Exchange.IsPairEdge}
- The square's products: at each `i`, `α₁[|n₁|] α₂[|n₂|]`, `α′₁[|n₁|] α′₂[|n₂|]`, `γ₁[|n′|] γ′₁[|n|]` and `γ₂[|n′|] γ′₂[|n|]` are all `ν̃_i⁻¹`, the inverse of the base change `ν̃_i : z ↦ ν_i(z/z̄)`. {lean New.AutChar.baseChange}
- Splitting characters (5.3.205): `ρ[m]` is the Hecke character `z ↦ ρ(z/z̄) υ_E(z)^(−m)`. When `m + m′` is even, `ρ₁[m] ρ₂[m′] = ν̃⁻¹` exactly when `ρ₁ ρ₂ = ν⁻¹ υ^((m + m′)/2)`. {lean New.Exchange.spaceChar_mul_spaceChar_eq_iff} {lean New.AutChar.spaceChar}
- Tameness (5.3.213): if `ν` is tame of weight `μ` for `(𝔪, χ)`, then the inverse of `ν⁻¹ υ^(|J|/2)`, for any index set `J`, is tame for `(𝔪, χ)`, of some weight. {lean New.Exchange.IsTameFor.exists_inv_rankTwist_inv} {lean New.Exchange.IsTameFor}
- Lift, then transpose (5.3.231): if `(U₁, A)`, `(U₂, A)` are edges `T₁ → T`, `T̄₂ → T̄` and `(α₁ α₂)⁻¹` at `i` is tame for `(𝔪, χ)`, then `Θ_i(gX) = χ(det g) Θ_i(X)` for invertible `g`. {lean New.Exchange.pairTransposedLift_comp_pairLift_mul}
- Transpose, then lift (5.3.232): if `(A′, U₁)`, `(A′, U₂)` are edges `T̄′ → T̄₁`, `T′ → T₂` and `(α′₁ α′₂)⁻¹` at `i` is tame for `(𝔪, χ)`, then `Θ′_i(Yg) = χ(det g) Θ′_i(Y)` for invertible `g`. {lean New.Exchange.pairLift_comp_pairTransposedLift_mul}
- The sums (5.3.237): for a square there are `C > 0` and `ξ`, and for each `i` a `c` with `‖c‖² = C L_*(h) ≠ 0` for `ν_i`, such that `Σ_Y Ψ′(Y) Θ′_i(Y) = (ξ / c) Σ_X Ψ(X) Θ_i(X)` for `Ψ`, `Ψ′` matched for `σ` and `χ_i`. {lean New.Exchange.exists_sum_pairLift_comp_pairTransposedLift_eq_smul} {lean New.Exchange.lValueProd} {lean New.AreMatched}

## Proof
1. Through `σ`, `|n₁| + |n₂| = |n′| + |n|`. {lean lines 923-926}
2. The square gives `|n′| = |n| + 2h`, so `|n₁| + |n₂| = 2|n| + 2h` is even. {lean lines 927-928}
3. So, at each `i`, if `ρ₁[|n₁|] ρ₂[|n₂|] = ν̃_i⁻¹` then `ρ₁ ρ₂ = ν_i⁻¹ υ^((|n₁| + |n₂|)/2)` (5.3.205), and its inverse is tame for `(𝔪_i, χ_i)` (5.3.213). {lean lines 929-933}
4. For `Θ`: step 3 on the first product makes `(α₁ α₂)⁻¹` tame, and 5.3.231, with the square's first two edges, gives `Θ_i(gX) = χ_i(det g) Θ_i(X)`. {lean lines 934-937}
5. For `Θ′`: step 3 on the second product makes `(α′₁ α′₂)⁻¹` tame, and 5.3.232, with the last two edges, gives `Θ′_i(Yg) = χ_i(det g) Θ′_i(Y)`. {lean lines 938-940}
6. The identity of sums is 5.3.237, applied to the same square. {lean lines 941-941}

## About this proof
This is One Square: the two composites from `U₁` to `U₂`, through `A` and through `A′`, transform by the same character `χ_i ∘ det` and agree on matched functions up to the constant `ξ / c`. The work is in 5.3.231, 5.3.232 and 5.3.237. This proof only turns the square's conditions on splitting characters into the tameness those lemmas ask for: as the rank of `W` is even, a product of two splitting characters equal to `ν̃_i⁻¹` means the product of the two characters is `ν_i⁻¹ υ^((|n₁| + |n₂|)/2)`, whose inverse is tame. Only the two products on the side of `U₁`, `U₂` are used here; all four enter 5.3.237. Its user 5.3.239 rewrites this as the square law for numbers.

## Not opened
- The proofs of 5.3.205, 5.3.213, 5.3.231, 5.3.232 and 5.3.237.
- The definitions of the types, the edges, the theta lifts and their transposes, matched functions and the L-value product, beyond the words above.
