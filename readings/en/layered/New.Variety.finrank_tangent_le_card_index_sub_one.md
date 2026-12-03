## What this proof uses
- Standing assumptions: a CM field `E` with ring of integers `𝓞 E`; PEL data `D` with distinguished element `ξ` and an index set of `n` elements; a theta family; an algebraically closed field `k` and a `k`-vector space `L` with dual `L*`; an object `y₀` over `k`, and an object `y` over `k ⊕ L*` reducing to `y₀`, with `𝓞 E` acting on `y` through `k`. {lean New.Variety.finrank_tangent_le_card_index_sub_one} {lean New.PEL} {lean New.ThetaFamily}
- Notation: `𝔭` is the kernel of `𝓞 E → k`, and `k[ε] = k ⊕ k`. A `𝔭`-torsion point over a `k`-algebra `C` is a `C`-point of the group scheme of `y₀` killed by `𝔭`, and a point is infinitesimal for a ring map `ψ` when it becomes `0` along `ψ`. {lean New.Variety.placeTorsion} {lean New.ThetaObject.groupScheme} {lean New.IsInfinitesimal}
- Good places: if `D` is good at `𝔭`, the characteristic of `k` is a prime, and there are `c ≠ 0` in `𝔭` and `u ≡ 1` modulo `𝔭` with `u 𝔭 ⊆ (c)`. There is also an integer `b` with `ξ − b ∈ 𝔭` and `ξ − b` coprime to `ξ̄ − b`, plus a condition on the level. {lean New.Variety.ringChar_prime_and_exists_isCoprime_of_isGoodAt_ker}
- The logarithm: over a ring where `ξ − b` acts as `0`, there is a map `ω` from points to the ring such that, on points `z` infinitesimal for a square-zero `ψ`, `ω(r z)` is `r` times `ω(z)`, `ω(z) = 0` forces `(ξ̄ − b) z = 0`, `ω` is additive, `ψ(ω(z)) = 0`, and `ω` is natural in the ring. {lean New.ThetaObject.exists_tangent_log}
- Lifting points: as `y₀` is the reduction of `y`, every point `z` of `y₀` over a local `k`-algebra `C` lifts to a point of `y` over `C ⊕ Hom(L, C)` that reduces to `z`; the image of a lift along `φ : C → C′` lifts the image of `z`. {lean New.ThetaObject.IsPullbackAlong.isGroupBaseChange} {lean New.Variety.TangentBound.exists_point_lift} {lean New.Variety.TangentBound.sqZeroSpecMap_point_lift}
- Infinitesimal points: a point of `y` over `C ⊕ Hom(L, C)` that reduces to `0` is infinitesimal for the first projection, and a multiple of an infinitesimal point is infinitesimal. {lean New.Variety.TangentBound.isInfinitesimal_of_comp_eq_zero} {lean New.IsInfinitesimal.smul}
- Counting: let `y₀` be the reduction at a good `𝔭` of an object over a valuation subring of `ℂ` with full level structure, and `f_C(z) : L → C` semilinear in the `𝔭`-torsion point `z` over a local `C`. If `f` is natural in `C`, is `0` on points over `k[ε]` reducing to `0`, and kills only `l = 0` on finite local `C`, then `L` has dimension at most `n − 1`. {lean New.Variety.finrank_le_of_placeTorsion}
- The last step: let `y₀` be rigid, and let `l ∈ L` be `0` when the pull-back of `y` along `(r, φ) ↦ r + φ(l) ε` is constant. If the second component of `ω(c Z)` is `0` at `l` for the chosen lift `Z` of each `𝔭`-torsion point over a finite local `k`-algebra, then `l = 0`. {lean New.Variety.TangentBound.eq_zero_of_forall_snd_logarithm_eq_zero}

## Proof
1. As `D` is good at `𝔭`, the characteristic of `k` is a prime, and there are `c`, `u` and `b` as in the good-places lemma. {lean lines 786-794}
2. As `ξ − b ∈ 𝔭` and `𝓞 E` acts on `y` through `k`, `y` has a logarithm `ω`. Each point `z` of `y₀` over a local `C` has a chosen lift `Y(z)` over `C ⊕ Hom(L, C)`. {lean lines 795-805}
3. For a `𝔭`-torsion point `z`, `c z = 0`, so `c Y(z)` reduces to `0` and is infinitesimal. {lean lines 806-810}
4. `ω(c Z)` is the same for every lift `Z` of `z`: `Z − Y(z)` is infinitesimal and `c` maps to `0` in `k`, so `ω(c (Z − Y(z))) = 0`, and additivity gives the rest. {lean lines 811-820}
5. Let `f_C(z) : L → C` be the second component of `ω(c Y(z))`. By steps 3 and 4 it is additive in `z`, and the action of `r ∈ 𝓞 E` becomes multiplication by its image in `k`. {lean lines 821-829}
6. By the counting lemma it remains to check its three conditions. Naturality: the image of `Y(z)` along `φ` lifts the image of `z`, so step 4 and the naturality of `ω` give it. {lean lines 830-833}
7. Points over `k[ε]` reducing to `0`: as `z` is `0` at `ε = 0`, `Z′ = Y(z)` minus its value at `ε = 0` also lifts `z` and is infinitesimal for `ε ↦ 0`. So `ω(c Z′)` is the image of `c`, which is `0`, times `ω(Z′)`. {lean lines 834-847}
8. Only `l = 0` is killed: if every `f_C(z)` with `C` finite and local is `0` at `l`, the last step gives `l = 0`. {lean lines 848-856}

## About this proof
The proof bounds `L` by producing enough maps `L → C`. Each `𝔭`-torsion point `z` is lifted to `y`, multiplied by `c ∈ 𝔭`, and sent to the second component of its logarithm. The factor `c` makes the lift infinitesimal and makes the result independent of the lift. The counting lemma turns naturality, vanishing on tangent vectors and separation into the bound `n − 1` on the dimension of `L`; separation is the last step, where a nonzero `l` gives a deformation that is not constant. Its user exists_smooth_near_arc applies it at the closed point of an arc, where it bounds the first-order deformations by `n − 1` for a smoothness criterion.

## Not opened
- The proofs of the good-places lemma, the logarithm, the lifting, the counting lemma and the last step.
- The definitions of a good place, of rigidity, and of a full level structure, beyond the words above.
