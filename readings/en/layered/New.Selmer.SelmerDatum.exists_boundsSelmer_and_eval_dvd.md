## What this proof uses
- Standing assumptions: a CM field `E`, a prime `ℓ`, the valuation `v` on `ℤ̄_ℓ` with `v(ℓ) = 1`, the integers `O` of a finite extension of `ℚ_ℓ` with a uniformiser `ϖ`, places `S₀` and `g₀ ∈ Gal(ℚ̄/E)`; naturals `μ`, `L` and a rational `δ`. {lean New.Selmer.SelmerDatum.exists_boundsSelmer_and_eval_dvd} {lean New.intQpBar} {lean New.ellVal}
- The datum and its number: a Selmer datum `T` over `O`, a lattice with an action of `Gal(ℚ̄/E)`, unramified outside its places `⊆ S₀`, with its relations; `β_T` is a global term plus local terms at its places plus a term for `g₀`, counted in lengths over `O`. {lean New.Selmer.SelmerDatum.β} {lean New.Selmer.SelmerDatum.classRelations}
- The tied primes (7.4.13), for properties `V` and a set `W`: `Q` is a set of auxiliary primes with first prime `P₀ ∈ Q`; each `𝔮 ∈ Q` carries a Frobenius element `φ_𝔮`, a tame generator `γ_𝔮`, a character `λ_𝔮` to `ℤ/ℓ^L`, and a slope `s_𝔮` for the index `i` of `T`. A cocycle `z` is tied at `𝔮` if `z(γ_𝔮) = s_𝔮 z(φ_𝔮)`, and likewise at the conjugate prime. {lean New.Selmer.IsTiedPrimes} {lean New.Selmer.tieRelations}
- The hypotheses: the elements with the property `V_i` act trivially on `T` modulo `ℓ^μ`; `L ≠ 0`, `δ ≤ 1` and `μ ≤ L δ`; the Selmer group of `T` modulo `ℓ^μ` tied at the primes of `Q` other than `P₀` has length over `O` at most `β_T`. {lean New.Selmer.SelmerDatum.tiedSelmer}
- Selmer at a point (7.4.141): for relations `R` and a point `ξ` over a discrete valuation ring `O′` of characteristic zero over `O`, `Sel_R(ξ)` is the Selmer module mod `ℓ^μ` obeying `R` of `T` twisted by `∏ (1 + ξ_𝔮)^(λ_𝔮)`, unramified outside `T`'s places, `Q` and conjugates. {lean New.Selmer.selmerAtPoint} {lean New.Selmer.unionWithConj}
- Bounding Selmer (7.4.246): `P` over `O` bounds Selmer for `R` if `len Sel_R(ξ)` is at most the number of factors of a uniformiser of `O′` in `P(ξ)`, at every such `ξ`. {lean New.Selmer.BoundsSelmer}
- Sharp polynomials (7.4.144): for any relations `R` and any point `ξ₀` over such an `O′`, some `P` bounds Selmer for `R` and has exactly `len Sel_R(ξ₀)` factors of a uniformiser in `P(ξ₀)`. {lean New.Selmer.exists_sharp_polynomial}
- The point `0` (7.4.178): at `ξ = 0` the twist is trivial, so `Sel_R(0)` is the Selmer module of `T` mod `ℓ^μ` obeying `R`. {lean New.Selmer.selmerAtPoint_zero}
- The line (7.4.172, 7.4.247, 7.4.248): its direction has entry `1` at `P₀` and `s_𝔮` at `𝔮 ≠ P₀`. Restricting `G` to the line gives `G(Y, s_𝔮 Y, …)` in one variable, whose value at `y` is `G` at the point of the line at `y`. {lean New.Selmer.lineDirection} {lean New.Selmer.restrictToLine} {lean New.Selmer.eval₂_restrictToLine}
- The tie polynomial (7.4.177): `P¹` is the product of `det((1 + Y) T(g) − 1)` over `g = φ_𝔮` and its conjugate inverse, `𝔮 ∈ Q` other than `P₀`. {lean New.Selmer.tiePolynomial}
- Untying (7.4.187): let `T` mod `ℓ^μ` be trivial on inertia outside `S₀` and at the elements with `V_i`, and let `ℓ^μ` divide `Σ_{j<ℓ^L} α^j` whenever `y` divides `α − 1`. At the point of the line at `y`, adding the ties at `Q ∖ {P₀}` lowers the Selmer length by at most the uniformiser factors in `P¹(y)`. {lean New.Selmer.IsTiedPrimes.relLength_tied_le}
- Inertia (7.4.251): `T` mod `ℓ^μ` is trivial on the inertia groups above the places outside `S₀`. {lean New.Selmer.SelmerDatum.reduceModPow_eq_one}
- Geometric sums: if `f : O′ → ℤ̄_ℓ` reflects divisibility, `δ ≤ 1`, `v(f(α − 1)) ≥ δ` and `μ ≤ L δ`, then `ℓ^μ` divides `Σ_{j<ℓ^L} α^j`. In `ℤ̄_ℓ` one element divides another exactly when its valuation is at most the other's. {lean New.Selmer.pow_dvd_geom_sum} {lean New.Selmer.dvd_iff_ellVal_le}
- Lengths: for two submodules of one module, the length of the first is its length modulo the second plus the length of their intersection, and length is monotone. {lean New.relLength_add_length_inf} {lean New.length_mono}

## Proof
1. Write `R_T` for `T`'s relations and `R₀` for `R_T` with the ties at `Q ∖ {P₀}`. The characters `λ_𝔮` are locally constant, as `Q` is a set of tied primes. {lean lines 308-313}
2. Sharp polynomials at `0` give `G` that bounds Selmer for `R₀`, with `len Sel_{R₀}(0)` factors of `ϖ` in `G(0)`. {lean lines 314-319}
3. Let `P⁰` be `G` restricted to the line. Its constant term is `G(0)`, and by the point `0`, `Sel_{R₀}(0)` is the tied Selmer group, of length at most `β_T`, so `G(0)` has at most `β_T` factors of `ϖ`. {lean lines 320-323}
4. Given `O′`, `f` and `y` with `v(f(y)) ≥ δ`, let `ξ` be the point of the line at `y`. Sharp polynomials at `ξ` give `P` that bounds Selmer for `R_T`, with exactly `len Sel_{R_T}(ξ)` uniformiser factors in `P(ξ)`. {lean lines 324-331}
5. If `y` divides `α − 1`, then `v(f(α − 1)) ≥ v(f(y)) ≥ δ`, so geometric sums give `ℓ^μ | Σ_{j<ℓ^L} α^j`. With inertia and the hypothesis at `V_i`, untying bounds the length of `Sel_{R_T}(ξ)` modulo `Sel_{R₀}(ξ)` by the factors in `P¹(y)`. {lean lines 332-336}
6. By lengths, `len Sel_{R_T}(ξ)` is that relative length plus at most `len Sel_{R₀}(ξ)`, and `G` bounds the latter by the factors in `G(ξ) = P⁰(y)`. So `P(ξ)` divides `P⁰(y) P¹(y)` in `O′`. {lean lines 337-341}
7. Applying `f` gives the divisibility in `ℤ̄_ℓ`. {lean lines 342-345}

## About this proof
This makes the polynomial `P` of one Selmer datum and controls it on a line. Two polynomials are taken sharp: `G` for the tied module at the point `0`, which gives `P⁰` with at most `β_T` factors of `ϖ` in `P⁰(0)`, and `P` for the untied module at the point `ξ` of the line at `y`. At `ξ` the untied length is the tied length plus what the ties cut, so it is bounded by `G` at `ξ` and by the tie polynomial at `y`. The condition `v(f(y)) ≥ δ` with `μ ≤ L δ` is what makes the ties cut little: it is the geometric sum hypothesis of untying. Its user 7.4.255 picks `y` generic for `P⁰` and `P¹`.

## Not opened
- The proofs of sharp polynomials (7.4.144), untying (7.4.187), the point `0` (7.4.178), restriction to the line (7.4.248), inertia (7.4.251) and geometric sums.
- The definitions of the Selmer datum, its number `β_T`, its relations, the tied Selmer group, the tied primes and the Selmer module at a point, beyond the words above.
