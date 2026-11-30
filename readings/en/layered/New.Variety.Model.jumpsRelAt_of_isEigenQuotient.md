## What this proof uses
- Standing assumptions: a CM base field `E`; a model `X` over `R` (a Kuga–Sato tower at a neat level) with base `Z` and `ℓ`-adic cohomology groups `V^n(Z)`, `n ≤ 2 dim X`, with their Galois action; Hecke eigenvalues `θ` at the safe places; a place `A` of `Ω`; a multiset `J` of integers.
- The hypotheses: every member of `J` is a weight `h ≥ 0` in which `θ` occurs; `R` maps into the integers of `A`; Hecke operators `T` act on each `V^n(Z)` through the legs of the levels and commute with the Galois action; the cohomology is crystalline at `A`; and `(r, F)` is the largest quotient on which `T` acts by `ιℓ ∘ θ`, for the decomposition group of `A`.
- The largest eigen-quotient: the maps `F` are equivariant from the cohomology to `r`, their values span, they turn each `T` into the scalar `θ`, and they are universal among such families. {lean New.Variety.IsEigenQuotient}
- The conclusion, jumps related at `A`: for every local datum `e` at `A` and every `γ` agreeing with `g ∈ Gal(ℚ̄_ℓ/ℚ_ℓ)` such that `ιℓ⁻¹ ∘ g⁻¹ ∘ e` is the embedding of `E` in `ℂ`, each member of `J` is a Hodge–Tate jump of `r` at `γ`; for other `(e, g)` it says nothing. {lean New.GaloisRep.JumpsRelAt}
- Occurring in weight `h`: for every combination `p` of words in the Hecke elements `τ` with `p(θ) = 1`, some `b p`, `b` in the Hecke algebra, is not `h`-null. {lean New.Variety.OccursInWeight}
- `h`-null: for regular `b` and every `α`, its Lefschetz sums in weight `h` vanish. {lean New.Variety.IsNullHecke}
- Killing a weight that is not a jump: for the eigen-quotient of crystalline cohomology under Hecke operators commuting with each other and with the Galois action, if `u` is not a Hodge–Tate jump of `r` at `γ`, agreeing with `a`, some combination `c` of words has `c(a ∘ θ) = 1`, and `c(T)` kills the vectors of weight `u` in each `ℂ_ℓ ⊗ V^n(Z)`. {lean New.Variety.IsEigenQuotient.exists_sum_baseChange_eq_zero_of_jump_eq_zero}
- Null Hecke elements from a killed weight: at a neat level, with `R` mapping into `A` and `T` acting through the legs (each word of Hecke elements acting on coset sums as the matching word in `T`), if `c(T)` kills all vectors of weight `h`, then `b c(τ)` is `h`-null for every `b`, with `c(τ)` the same combination of Hecke elements, read through `ε : ℂ ≅ ℚ̄_ℓ` compatible with `A`. {lean New.Variety.Model.isNullHecke_mul_of_kills_weight}
- Atlases: a proper scheme whose base change is smooth of dimension `d` has an atlas of dimension `d` on its points (with `d` étale coordinates per chart), and such an atlas gives a charting. {lean New.Variety.hasAtlas_algPointsOf} {lean New.Variety.HasAtlas.exists_isCharting}

## Proof
1. The base `Z` is smooth and proper, so its points have an atlas, hence a charting. {lean lines 506-508}
2. Take a local datum `e` at `A`, a `γ` agreeing with `s ∈ Gal(ℚ̄_ℓ/ℚ_ℓ)` with `ιℓ⁻¹ ∘ s⁻¹ ∘ e` the embedding of `E` in `ℂ`, and a member `h ≥ 0` of `J`, and suppose `h` is not a jump of `r` at `γ`. Let `ε = s ∘ ιℓ`, which identifies `ℂ` with `ℚ̄_ℓ` compatibly with `A`. {lean lines 509-518}
3. Since `h` is not a jump, some combination `c` of words has `c(s ∘ ιℓ ∘ θ) = 1`, and `c(T)` kills the vectors of Hodge–Tate weight `h`. {lean lines 519-527}
4. Read through `ε`, `c(θ) = 1`; and every `b c(τ)` is `h`-null, since `c(T)` kills weight `h`. This contradicts `θ` occurring in weight `h`. {lean lines 528-533}

## About this proof
This reads Hodge–Tate jumps of a Hecke eigen-quotient of the cohomology off the Lefschetz side. That `θ` occurs in weight `h` means: no Hecke combination `p` with `p(θ) = 1` makes all `b p` null in weight `h`. The proof is by contradiction. If `h` were not a jump of `r`, the universality of the eigen-quotient gives a combination `c` with `c(θ) = 1` killing every vector of Hodge–Tate weight `h`. The null-Hecke lemma then makes every `b c(τ)` null in weight `h`, which occurrence forbids. So every member of `J` is a jump. Its user is the existence of the Galois representation attached to an eigensystem (`exists_galois_rep`).

## Not opened
- The proofs of the two lemmas the argument rests on: killing a weight that is not a jump, and the null-Hecke lemma.
- The definitions of the Hecke action through legs, the Lefschetz sums, crystalline representations and Hodge–Tate jumps, beyond the words above.
