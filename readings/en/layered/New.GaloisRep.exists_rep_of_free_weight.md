## What this proof uses
- Standing assumptions: a prime `ℓ` with an isomorphism `ι` from `ℂ` to the algebraic closure of `ℚ_ℓ`; a CM field `E` containing a primitive 5040th root of unity and `ℚ(√−D)`, with `D ≡ 3` modulo `4`; an odd rank `a`; `Ω` an algebraic closure of `E`.
- The places: `v` over the prime of `ℚ(√−D)` below a place `z` above `ℓ`, apart from `u`; `x` over the same prime, apart from `v` and `u`, induced by an `ℓ`-adic embedding `θ` whose complex place induces neither `u` nor its conjugate. {lean New.GaloisRep.IsPlaceApart}
- The place `u`: it lies over a split prime of `ℚ(√−D)` prime to `D`, and `u = z` if `u` is above `ℓ`. {lean New.GaloisRep.IsSplitPrimeToDisc}
- The weights: `μ` equals `κ` at the infinite places that induce `u` or its conjugate, and at each other infinite place the `a` integers `−Σ_{j < h < a} (μ_h + 1)`, for `j < a`, are free. {lean New.HasNoSmallRelations}
- Free integers: `e_1, …, e_a` are free if two vectors of natural numbers with the same sum, at most `(a + 1)²`, and the same weighted sum `Σ α_i e_i` are equal. {lean New.HasNoSmallRelations}
- The level: `K` with character `χ` has the cuspidal type `ϑ` at `v`: the matrices `≡ 1` modulo `v`, placed at `v`, lie in `K` and `χ` is `ϑ` on them; `v` is in the finite set `U`, and `x` and its conjugate are not. {lean New.GaloisRep.IsTypeLevel}
- The form: `g` of weight `μ` and type `χ` at `K`, spherical off `U` with Hecke polynomials `Q`: nonzero, fixed by the integral points trivial at `U`, with polynomial `Q(w)` at each split `w` with `w` and its conjugate off `U`. {lean New.IsSphericalOff}
- Free jumps: if those integers are free at the complex place of `σ`, the jumps of the weight at `σ` contain `a` free integers. {lean New.HasNoSmallRelations.exists_mem_jumps}
- Representations of a cuspidal type: let `f` of weight `κ` be spherical off `S` with polynomials `P` and transform by a cuspidal type at a split `w₀ ∈ S` over a prime prime to `D`. Let `v` and its conjugate be off `S`, over the prime below `w₀`, induced by an `ℓ`-adic embedding `ε`, with `a` free jumps of `κ` at `ε`. {lean New.GaloisRep.exists_rep_of_cuspidal_type}
- Its conclusion: some continuous `r` of rank `a` has characteristic polynomials `ι P` at most Frobenius elements, and at a place `w'` over a split prime prime to `D` (over the prime below `w₀` if `w'` is above `ℓ`), with `w'` and its conjugate off `S`, `r` is spherical above `w'` with the jumps of `κ`. {lean New.GaloisRep.exists_rep_of_cuspidal_type}
- Spherical above a place: at every place `A` of `Ω` over `w`, `r` is good, its jumps are those given, and the polynomial kills every geometric Frobenius at `A`. {lean New.GaloisRep.IsSphericalAbove}
- An infinite place inducing a place: if a complex embedding `σ` of `E` induces `w`, its infinite place induces `w` or its conjugate. {lean New.inducesPlacePair_mk}

## Proof
1. The matrices `≡ 1` modulo `v`, placed at `v`, act on `g` by `ϑ`, since they lie in `K` and `χ` is `ϑ` on them. {lean lines 484-488}
2. The complex place of `θ` induces neither `u` nor its conjugate, so `μ` is free there, and its jumps at `θ` contain `a` free integers `e`. {lean lines 490-492}
3. `x` lies over the prime below `v`, and so does `u` if it is above `ℓ`. {lean lines 493-495}
4. With `w₀ = v`, `S = U`, the place `x` in the role of `v`, `ε = θ` and `w' = u`, the cuspidal-type result gives a continuous `r` with characteristic polynomials `ι Q` at most Frobenius elements, spherical above `u` with the jumps of `μ` if `u` and its conjugate are off `U`. {lean lines 496-499}
5. At a place over `u` the jumps of `μ` are those of `κ`: an embedding that induces `u` has an infinite place inducing `u` or its conjugate, where `μ` equals `κ`. {lean lines 501-504}

## About this proof
The seed representations say that, in the split case, a form of a cuspidal type at a place `v` above `ℓ`, with weight free away from the infinite places of `u` and equal to `κ` at them, has a continuous Galois representation with the right characteristic polynomials, and that it is spherical above `u` with the jumps of `κ` when `u` is a good place. This proof only arranges the hypotheses of the representations of a cuspidal type: the type of `g` at `v` from the level, free jumps at the embedding `θ` that induces the auxiliary place `x`, and the position of `x` and `u` over the prime below `v`. It then changes the jumps of `μ` above `u` into those of `κ`. All the weight is in the representations of a cuspidal type, which this proof uses once.

## Not opened
- The proof of the representations of a cuspidal type (forms on definite frames, the cohomology of a PEL model, twists, and the joining of the embeddings through the free jumps).
- What "good" means at a place (unramified or crystalline) beyond these words, and the jumps of a weight.
- Why free jumps are needed for the joining.
