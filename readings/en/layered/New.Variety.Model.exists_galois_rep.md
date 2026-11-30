## What this proof uses
- Standing assumptions: a CM field `E` with a base embedding, containing the imaginary quadratic field `ℚ(√−d₀)`; a model `X` of the Kuga–Sato tower of rank `a ≥ 1` over `R`, level `𝔑`, parameter `ν`; a prime `ℓ` with `ιℓ : ℂ ≃ ℚ̄_ℓ`; `Ω` an algebraic closure of `E`; `θ` a system of Hecke eigenvalues at the safe places; `J` a multiset of integers.
- Safe places: a place `w` of `E` is safe if the place of `ℚ(√−d₀)` below it is split and prime to the discriminant, and the level `𝔑` lies neither in `w` nor in any place above the conjugate of that place. {lean New.Variety.IsSafe}
- The hypotheses: the level `𝔑` is neat; `R` is the localization of `𝓞 E` at `M`, and `M` lies outside every safe place; every member of `J` is `≥ 0`; `θ` occurs, with the parameter `ν`, in every weight `h ∈ J`.
- The model: a base `Z` smooth of relative dimension `n₀` and proper over `R`; at each level `i` a reduced `W_i`, closed in a projective space, with a Galois covering `π : W_i → Z` and legs `u_g : W_i → Z`, one for each coset of the level subgroup `K`, `u₁` the leg of `1`; translates reach every large level; maps `m_α : Z → Z`. {lean New.Variety.Model}
- Occurring in a weight: `θ` occurs in weight `h` if, for every combination `c` of words in the Hecke operators with `c(θ) = 1`, some `b · c` with `b` in the Hecke algebra is not `h`-null. {lean New.Variety.OccursInWeight}
- Spherical above a place, with a relation `∼`: at every place `A` of `Ω` over `w`, (a) `ρ` is good at `A`, (b) its jumps are related by `∼` to the family that is `J` at the embedding `E → ℂ` and empty at the others, (c) the polynomial `P` kills every geometric Frobenius at `A`. {lean New.GaloisRep.IsSphericalAbove}
- Through spherical above a place, good at a place: if `ℓ` is a unit at `A`, `ρ` is trivial on the inertia group of `A`; along every local datum at `A`, its restriction to the decomposition group of `A` is crystalline. {lean New.GaloisRep.IsGoodAt}
- The relation 'occurs in': a multiplicity that is nonzero in the first is nonzero in the second. {lean New.GaloisRep.OccursIn}
- The Hecke polynomial: for `q`, `N` and a sequence `t`, `Σ_{j=0}^{N} (−1)^j q^{j(j−1)/2} t_j X^{N−j}`; at a safe place `w` it is taken with `q` the size of the residue field, `N = a` and `t_j = ιℓ(θ(w, j))`. {lean New.heckePoly}
- Covers are smooth after base change: for a Galois covering `W → Z` over a domain `R`, with `W` proper and reduced and `Z` separated and smooth of relative dimension `d`, the base change of `W` to a field of characteristic `0` containing `R` is smooth of relative dimension `d`. {lean New.Variety.IsGaloisCovering.smoothOfRelativeDimension_baseChange}
- Localizations of Noetherian rings: a localization of a Noetherian ring is Noetherian. {lean IsLocalization.isNoetherianRing}
- Atlases from smoothness: if `W` is proper over `R` and smooth of relative dimension `d` after base change to `k`, its functor of points on `k`-algebras has an atlas of dimension `d`. {lean New.Variety.hasAtlas_algPointsOf}
- Chartings from atlases: over a Noetherian `k`, a functor with an atlas of dimension `d` has a subfunctor that is a charting. {lean New.Variety.HasAtlas.exists_isCharting}
- The transfer: for a Galois covering `c : W → Y` of proper `R`-schemes with group `Δ`, pull-back along `c` on `ℓ`-adic cohomology is injective, and every class on `W` fixed by `Δ` lies in its image. {lean New.Variety.ellAdicCohom.transfer}
- The Hecke isogenies: for a split place `w` and a subspace `U` of `k_wᵃ`, the Hecke isogeny of `U` (an explicit matrix at `w` built from a coset representative of `U` and a power of the uniformizer) is a similitude whose inverse is integral, that is, it enlarges the standard lattice. {lean New.Variety.invHeckeIsogeny_mem_GUPlus}
- Finitely many eventualities: over a finite index set, a family of properties holds eventually for all members exactly when each holds eventually. {lean Filter.eventually_all}
- The Hecke elements: `τ_{w,j}` is the sum of the Hecke isogenies of the `j`-dimensional subspaces `U` of `k_wᵃ`. {lean New.Variety.heckeSum}
- Pull-back along a leg: for a contravariant functor `H`, the map `H(Z) → H(W_i)` along the leg of level `i` at a coset `q`. {lean New.Variety.Model.legPullback}
- The sum over cosets: the sum `Σ_g b_g ψ(gK)` for `b = Σ_g b_g [g]`, read through the coset map. {lean New.Variety.Model.cosetSum}
- The coset map: it sends `Σ_g b_g [g]` to `Σ_g b_g [gK]`. {lean New.Variety.cosetFn}
- Hecke actions exist: if pull-back along the leg of `1` is injective at every level with image containing the deck-invariant classes, and for each safe place `w` a level `l(w)` carries the Hecke isogeny of every `U`, there are operators `T` forming a Hecke action (next line). {lean New.Variety.Model.exists_isHeckeAction}
- Through Hecke actions exist, a Hecke action: operators `T(w, j)` on `H(Z)` that commute, and such that, pulled back along the leg of `1` at the level `l(w)`, `T(w, j)` is the sum of the leg pull-backs over `τ_{w,j}`; and on deep levels, for `b` supported on the similitudes that enlarge the standard lattice, `b` times a word in the `τ` acts as `b` with the same word in the `T`. {lean New.Variety.Model.IsHeckeAction}
- Pull-back commutes with the Galois action. {lean New.Variety.ellAdicCohom.map_galoisAction}
- The largest quotient: `(r, F)` with `F_i : V_i → ℚ̄_ℓ^N` equivariant, with values spanning `ℚ̄_ℓ^N`, turning each `T(σ)` into the scalar `θ(σ)`, and universal among such families. {lean New.Variety.IsEigenQuotient}
- The largest quotient exists: for finitely many finite-dimensional `V_i` over `ℚ_ℓ` and a topological group `Γ`, if the `T(σ)` commute with `Γ`, the largest quotient on which they act by `θ` exists, and `r` is continuous when each `g ↦ f(ρ_i(g) x)` is. {lean New.Variety.exists_isEigenQuotient}
- Continuity of the Galois action: for a class `x` and a linear map `l` to `ℚ̄_ℓ^N`, `g ↦ l(g x)` is continuous on the Galois group of `Ω` over a field below it, for `Y` proper and charted over `Ω`. {lean New.Variety.ellAdicCohom.continuous_galoisAction}
- Integrality at a place: if `R` is the localization of `𝓞 E` at denominators prime to `w`, then `R` is integral at every place `A` of `Ω` over `w`. {lean New.Variety.algebraMap_mem_of_isLocalization}
- Crystalline cohomology: for `R` Noetherian, `A` a `p`-adic place with `R` integral at `A`, and `Y` proper and charted over `R` and over `Ω`, (a) the decomposition group of `A` acts crystallinely on `Vⁿ(Y)`, given a congruence relation; here the relation is the empty one. {lean New.Variety.ellAdicCohom.isCrystalline_and_linearFrob_rel}
- Crystalline quotients: if every `ρ_i` is crystalline, so is the largest quotient `r`. {lean New.Variety.IsEigenQuotient.isCrystalline}
- Primes below a place: every maximal ideal `P` contains a prime number `t`, and the absolute norm of `P` is a positive power of `t`. {lean Ideal.exists_prime_and_absNorm_eq_pow}
- Primes not units: for `A` over `w`, `A(n) < 1` exactly when `n` lies in the ideal of `w`. {lean New.IsPlaceOver.valuation_natCast_lt_one_iff}
- Jumps from occurrence: at a neat level, for `T` a Hecke action commuting with Galois, `R` integral at `A`, crystalline cohomology, and `r` the largest quotient for the decomposition group of `A`, every `h ∈ J` (nonnegative, with `θ` occurring in weight `h`) is a Hodge–Tate jump of `r` at `A` for the embedding `E → ℂ`. {lean New.Variety.Model.jumpsRelAt_of_isEigenQuotient}
- Eichler–Shimura away from `ℓ`: with the levels `l w`, injective pull-backs and the pointwise identity `u₁^* T(w, j) = Σ u_U^*`, for `A` over `w` with `R` integral at `A` and `ℓ` a unit at `A`, the Hecke polynomial of `θ` at `w` kills `r(s)` for every geometric Frobenius `s` at `A`. {lean New.Variety.Model.aeval_heckePoly_eq_zero_of_isEigenQuotient}
- Eichler–Shimura at `ℓ`: with the same identity over the crystalline period ring `B_max`, crystalline cohomology and `r` the largest quotient for the decomposition group of `A` over `w`, the Hecke polynomial kills the decomposition representation of `r` at every Weil pair `(s, e)` (`s⁻¹` a Frobenius for `ℓ^e`; `e = 0` means inertia) with `s` a geometric Frobenius. {lean New.Variety.Model.isKilledBy_heckePoly_of_isEigenQuotient}
- Inertia acts trivially: for `A` containing the image of `R`, with a prime `t` in its maximal ideal and `ℓ` a unit, the inertia group of `A` acts trivially on `Vⁿ(Y)` for `Y` proper and charted. {lean New.Variety.ellAdicCohom.galoisAction_eq_one_of_inertia}

## Proof
1. The plan, from the proof's comment: `r` is the largest quotient of the cohomology `Vⁿ(Z)`, `n ≤ 2n₀`, on which the Hecke operators `T` act by `ιℓ ∘ θ`. Each local clause except the jumps holds for `Vⁿ(Z)` and passes to `r`; the jumps come from occurrence in weight. {lean lines 702-704}
2. The geometry.
   1. `Z` is smooth and proper, each `W_i` projective and reduced, and after base change to a field of characteristic `0` each `W_i` is smooth of relative dimension `n₀`, the covering being Galois. {lean lines 705-709}
   2. `R` is Noetherian, as a localization of `𝓞 E`; `Z` is charted over `R` and over `Ω`, and each `W_i` over `Ω`, through atlases of dimension `n₀`. {lean lines 710-714}
3. The transfer: at every level `i` and degree `n`, pull-back along the leg of `1` is injective, with image containing the deck-invariant classes. {lean lines 715-716}
4. The Hecke operators.
   1. A level for each safe place: for each `w` there is a level `l(w)` that carries the leg of every Hecke isogeny at `w`, for all subspaces `U` over the residue field at once, since each one reaches all large levels and there are finitely many `U`. {lean lines 717-722}
   2. The operators: the transfer of step 3 and these levels give, in each degree `n ≤ 2n₀`, operators `T` forming a Hecke action. {lean lines 723-724}
5. The identity the operators satisfy.
   1. Read off the Hecke action at `l(w)`: `u₁^* T(w, j) = Σ_U u_U^*`, over the subspaces `U` of dimension `j`, where `u₁` is the leg of `1` and `u_U` the leg at the Hecke isogeny for `U`. {lean lines 725-725}
   2. The same identity holds after extending scalars to the crystalline period ring `B_max`. Unfolding the leg pull-back, `τ_{w,j}`, the coset sum and the coset map puts both identities in pointwise form. {lean lines 726-730}
6. The operators commute with the Galois action: after the injective pull-back to the level `l(w)`, both sides agree, by the identity of step 5 and because pull-back commutes with Galois. {lean lines 731-734}
7. The largest quotient: since `T` commutes with Galois and the action is continuous, there is a largest quotient `(r, F)` of the sum of the `Vⁿ(Z)` on which `T` acts by `ιℓ ∘ θ`, with `r` continuous. {lean lines 735-737}
8. The representation is `ρ = r`; its local clause at a safe place `w` and a place `A` of `Ω` over `w`. {lean lines 738-767} {ai}
   In the Lean the order differs from the clause's: the crystalline half (8.5), the jumps (8.6) and Eichler–Shimura (8.7) are given at once, and the unramified half (8.8) is proved last.
   1. `R` is integral at `A`: this is where the hypothesis on `M` enters, since `M` lies outside `w`. {lean lines 740-742}
   2. Given a local datum at `A` (an embedding of `Ω` in `ℚ̄_ℓ` inducing `A`, so `A` is over `ℓ`), the decomposition group of `A` acts crystallinely on each `Vⁿ(Z)`: part (a) of the crystalline comparison, for the empty relation. {lean lines 743-747}
   3. `(r, F)` is also the largest quotient for the decomposition group of `A`, with the same maps `F`. {lean lines 748-753}
   4. The residue characteristic `t` of `w`: a prime in the ideal of `w`, and not a unit at `A`. {lean lines 754-757}
   5. Crystalline: along every local datum at `A`, `r` is crystalline, as a quotient of crystalline representations. {lean lines 758-758}
   6. The jumps: every `h ∈ J` is a jump of `r` at `A` for `E → ℂ`; here the neat level, the nonnegative weights and occurrence in each weight enter. {lean lines 759-759}
   7. Eichler–Shimura: away from `ℓ` the Hecke polynomial of `θ` at `w` kills `r(s)` for each geometric Frobenius `s` at `A`, and at `ℓ` it kills the decomposition representation at each Weil pair; here `M` and `θ` enter. {lean lines 760-761}
   8. Unramified, when `ℓ` is a unit at `A`: an inertia element `s` acts trivially on each `Vⁿ(Z)`, since `t` is in the maximal ideal of `A`; as the values of `F` span `ℚ̄_ℓ^N` and `F` is equivariant, `r(s) = 1`. {lean lines 762-767}

## About this proof
This is where a system of Hecke eigenvalues becomes a Galois representation. The representation is not built by hand: it is the largest quotient of the `ℓ`-adic cohomology of the Kuga–Sato model on which the Hecke operators act by the eigenvalues. Everything else is a property of cohomology that the quotient inherits: crystalline above `ℓ`, unramified elsewhere at safe places, and the Eichler–Shimura relation at each safe place, which makes the Hecke polynomial kill Frobenius. The one clause that cohomology does not give for free is the jumps; they come from the hypothesis that `θ` occurs in each weight of `J`, through a separate lemma. The proof is assembly: the Hecke action, the Eichler–Shimura relations and the crystalline comparison are each a named result with its own proof.

## Not opened
- The proofs of the Eichler–Shimura lemmas, of the jumps lemma, and of the existence of the Hecke action.
- The proofs of the transfer, of the crystalline comparison and of the charting lemmas.
- The fields of the model beyond those used here, and the definition of `h`-null Hecke elements.
