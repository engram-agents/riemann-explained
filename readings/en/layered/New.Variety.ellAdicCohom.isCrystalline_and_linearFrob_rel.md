## What this proof uses
- Standing assumptions: a prime `p`; a noetherian ring `R` and a field `K`, with `Ω` an algebraic closure of `ℚ` that is an algebra over both, compatibly with `R → K`; the valuation ring `A` of a `p`-adic place of `Ω` over `K`, with `R` mapping into `A`; schemes `W`, `Y` over `R`; a degree `n`. {lean New.Variety.ellAdicCohom.isCrystalline_and_linearFrob_rel}
- The place: an embedding `ε` of `Ω` in `ℚ̄_p` inducing `A`, with a map with open image from the decomposition group of `A` (the elements of `Gal(Ω/K)` that map `A` onto itself) to `G_p`, compatible with `ε`. {lean New.GaloisRep.PadicPlaceEmbedding} {lean New.decompGroup}
- The schemes: `Y` and `W` are proper over `R` and charted over `Ω`, and `Y` is also charted over `R`: the points have a subfunctor that is locally everything and built from pieces étale over tori. {lean New.Variety.IsCharted}
- The data: finitely many maps `u_i : W → Y`, exponents `b_i`, integers `m_i`, and elements `γ_i` of the decomposition group of `A`. {lean New.Variety.ellAdicCohom.isCrystalline_and_linearFrob_rel}
- The congruence relation: `Σ m_i [Frob^{b_i}(u_i(y))] = 0` as a formal sum of points, for every point `y` of `W` over a field of characteristic `p` that kills the prime of `R` of elements whose valuation in `A` is `< 1`. {lean New.Variety.CongruenceRelation}
- Weil pairs: the image of each `γ_i` in `G_p` and `b_i` form a Weil pair: it acts on the residue field of `ℚ̄_p` as `z ↦ z^{1/p^{b_i}}`. {lean New.Period.IsWeilPair}
- The conclusion, part (a): the representation `ρ` of the decomposition group on the degree-`n` `p`-adic cohomology `Vⁿ(Y)` is crystalline: the elements of `Bmax ⊗ Vⁿ(Y)` fixed by all `j(g) ⊗ ρ(g)`, with `j(g)` the image of `g` in `G_p` acting on `Bmax`, span it over `Bmax`. {lean New.Period.IsCrystalline} {lean New.Variety.ellAdicCohom} {lean New.Period.Bmax}
- The conclusion, part (b): `Σ m_i (u_i)^* ∘ L_i = 0` on `Bmax ⊗ Vⁿ(Y)`, where `L_i` is the `Bmax`-linear Frobenius of `ρ` at `γ_i` and `b_i`. {lean New.Period.linearFrob}
- A Kummer chart and a finite residue field: the decomposition group has a Frobenius element `φ`, and a domain in which `z^q = z` for all `z`, for some `q > 1`, is finite. {lean New.Lift.exists_kummerChart} {lean New.Variety.finite_of_forall_pow_eq}
- Weil pairs on the residue ring: if `(s, f)` is a Weil pair through `ε`, then `z^{p^f} = z` on `R ⧸ 𝔭`, `𝔭` the elements of `R` whose image has norm `< 1`. {lean New.Variety.pow_pow_eq_of_isWeilPair}
- Local cancellation: the congruence relation holds modulo `p` and a power of a small element near every closed point; there are `y ∈ O_C` and `q` with `p ∣ y^q` and `y^{c+1}` dividing the image of `𝔭`. {lean New.Variety.exists_cancels_frobPow_locally} {lean New.Variety.exists_dvd_pow_and_pow_dvd}
- A period algebra and a Witt lift: `A_max` has an `A_inf`-algebra structure killing `y`; a map from a perfect ring of characteristic `p` to `A_max` modulo its divided-power ideal has a unique lift from the Witt vectors. {lean New.Variety.exists_crysPeriodAlgebra} {lean New.Variety.IsCompleteTorsionFree.existsUnique_witt_lift}
- The period maps: maps `J` from `Bmax ⊗ Vⁿ` to the cohomology on `p`-adic tests with period coefficients, natural in the scheme and bijective on proper charted schemes. {lean New.Variety.exists_period_map}
- Density: the period coefficients have Zariski descent, so a locally-everything subfunctor is cohomologically dense and restriction to it is bijective. {lean New.Variety.HasPartitions.hasZariskiDescent} {lean New.Variety.IsCohomDense.isCohomEquiv}
- The main step: the pair `(b, s)`, with `z^{p^b} = z` on the residue field, acting with `ρ(s)`, sends the period `C(z)` of a crystalline class `z` to the period of its pull-back along `Frob^b` on points. {lean New.Variety.map_J_tensorAction_eq_pull}
- Spanning and the relation: the pull-backs of the crystalline classes span the cohomology, and on each period `C(z)` the sum `Σ m_i (u_i)^* L_i` vanishes. {lean New.Variety.span_range_crysComparison_pull_eq_top} {lean New.Variety.sum_linearFrob_apply_eq_zero}

## Proof
1. Take a Frobenius element `φ` of the decomposition group, and unpack the place: `G_p`-map, embedding `ε` with `A` the preimage of the integers of `ℚ̄_p`, and the compatibility. {lean lines 730-739}
2. Let `σ : R → O_C` come from `ε`, `𝔭` the preimage of the maximal ideal, and `k = R ⧸ 𝔭`; then `r ∈ 𝔭` exactly when `|ε(r)| < 1`, and `p ∈ 𝔭`. {lean lines 740-750}
3. A Weil pair `(s, f)` forces `z^{p^f} = z` on `k`; as `φ⁻¹` gives one with `f > 0`, `k` is a finite field of characteristic `p`. {lean lines 751-760}
4. Chart `Y` by a locally-everything `V`. Local cancellation gives `c`, then `y` and `q` with `p ∣ y^q` and `y^{c+1}` dividing the image of `𝔭`. {lean lines 761-767}
5. Give `A_max` the period-algebra structure killing `y`; then `k` maps to `A_max` modulo its divided-power ideal, with a unique Witt lift `g`. {lean lines 768-776}
6. `g` agrees with the given map on the Teichmüller lifts from `R`. Take the period maps `J`. {lean lines 777-783}
7. By Zariski descent `V` is dense, so `J` followed by restriction to `V` is an isomorphism from `Bmax ⊗ Vⁿ(Y)` to the cohomology of `V`. {lean lines 784-791}
8. For a crystalline class `z`, let `C(z)` be the period whose image is the pull-back of `z` along the reduction of points. {lean lines 792-797}
9. The main step: for every `s` in the decomposition group and every `b` with `z^{p^b} = z` on `k`, the pair `(b, s)` acting with `ρ(s)` sends `C(z)` to the period of the pull-back along `Frob^b`. {lean lines 798-805}
10. For `b = 0` the pull-backs span, so the `C(z)` span `Bmax ⊗ Vⁿ(Y)`. {lean lines 806-816}
11. The case `b = 0` of step 9 says that every `s` fixes `C(z)`; fixed elements that span give (a). {lean lines 817-821}
12. On each `C(z)` the relation holds, so by spanning it holds everywhere: (b). {lean lines 822-825}

## About this proof
This shows that the cohomology of a proper charted scheme is crystalline at a `p`-adic place, and that a congruence relation between maps and powers of Frobenius on points in characteristic `p` becomes a relation between the linear Frobenius operators. The proof reduces `R` to a finite residue field `k`, lifts it to the Witt vectors inside `A_max`, and compares `p`-adic cohomology with the cohomology on `p`-adic tests by period maps. There the periods `C(z)` of crystalline classes span, every Galois element fixes them, and a Weil pair moves them by Frobenius on points; both parts follow. Its users are the Galois representation of a model (`exists_galois_rep`) and the Hecke-polynomial bound on eigen-quotients.

## Not opened
- The proofs of the Kummer chart, the local cancellation, the period algebra, the Witt lift, the period maps, Zariski descent, the main step, the spanning and the relation on one period.
- The definitions of `Bmax`, `A_max`, `A_inf`, `p`-adic tests, period coefficients, charted schemes, the linear Frobenius and the `p`-adic cohomology, beyond the words above.
