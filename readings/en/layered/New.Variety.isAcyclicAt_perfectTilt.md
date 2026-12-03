## What this proof uses
- Standing assumptions: `O^♭` is the tilt of the ring of integers `O_C` of `C_p`, `p^♭` its element `ξ mod p`, and `𝔪` its maximal ideal. `V` is an `O^♭`-module killed by `p^♭`, and `b` a perfect `O^♭`-algebra, one on which `z ↦ z^p` is bijective. {lean New.Variety.isAcyclicAt_perfectTilt} {lean New.Variety.PerfectAlg}
- Tests and the coefficients: `perfectTilt` sends a `p`-adic test `S` to its tilt `S^♭` as a perfect `O^♭`-algebra. The coefficients send a perfect `O^♭`-algebra `B` to `B ⊗ V ⊗ 𝔪`, tensor products over `O^♭`. {lean New.Variety.PadicTest.perfectTilt}
- Acyclic at `b` (`IsAcyclicAt`): restriction from the cohomology of `h_b = Hom(b, –)` on perfect algebras to that of its points `Hom(b, S^♭)` in tilts of tests is bijective in every degree `n`. {lean New.Variety.IsAcyclicAt}
- Bijective up to `r` (`allBijective_iff_forall_bijectiveUpTo`): maps `f_n` satisfy the first `r` of the conditions `f₀` injective, `f₀` surjective, `f₁` injective, and so on. All `f_n` are bijective exactly when this holds for every `r`. {lean New.Variety.allBijective_iff_forall_bijectiveUpTo}
- A cover with the claim known (`exists_isPointwiseSurjective_and_isAcyclicAt`): every perfect `b` has a map `y : b → b′` of perfect `O^♭`-algebras, through which every map from `b` to the tilt of a test factors (`y` is onto on points), such that the coefficients are acyclic at `b′`. {lean New.Variety.exists_isPointwiseSurjective_and_isAcyclicAt}
- Covers: `q : E → Y` is a cover for coefficients `F` when the inclusion of the image of `q` into `Y` induces bijections on cohomology with coefficients `F` in every degree. A map onto at every object is a cover (`isCover`). {lean New.Variety.IsPointwiseSurjective.isCover}
- v-descent (`isCover_of_points`): if `p^♭` kills `V` and every map from `b` to the tilt of a test factors through `y : b → b′`, then `h_{b′} → h_b` is a cover for the coefficients `B ↦ B ⊗ V ⊗ 𝔪`. {lean New.Variety.isCover_of_points}
- The Čech step (`bijectiveUpTo_of_cech_pred`): for a functor `φ`, take covers `q : E → Y` and `q′ : E′ → Y′`, `u : Y′ → Y∘φ` and `v : E′ → E∘φ` with `q′` then `u` equal to `v` then `q∘φ`. If the comparison (restriction on cohomology) along `v` is bijective, and on every fibre power the induced comparison meets the first `r − 1` conditions, then the comparison along `u` meets the first `r`. {lean New.Variety.Comparison.bijectiveUpTo_of_cech_pred}
- Fibre powers (`exists_repr_cech`): for a map `b → b′` of perfect algebras, each fibre power of `h_{b′}` over `h_b`, with `m + 1` factors, is `h_D` for a perfect algebra `D`, by a map bijective at every object. {lean New.Variety.exists_repr_cech}
- Changing the functors (`of_bijective`, `bijectiveUpTo_congr`): a map of functors bijective at every object is an equivalence for any coefficients. Comparisons along `u` and `v` meet the same conditions when `v` lifts `u` along equivalences. {lean New.Variety.IsCohomEquiv.of_bijective} {lean New.Variety.Comparison.bijectiveUpTo_congr}

## Proof
1. Acyclicity at `b` says all the comparison maps are bijective, so it is enough to show, for every `r`, that they meet the first `r` conditions. {lean lines 908-911}
2. Argue by induction on `r`, for all perfect `b` at once. {lean lines 912-912}
3. For `r = 0` there is nothing to show. {lean lines 913-913}
4. For `r + 1`, take `y : b → b′` onto on points with the claim at `b′`. Then `h_{b′} → h_b` (v-descent) and its points map are covers, and the claim at `b′` gives the Čech step's bijectivity; each fibre power is `h_D`, `D` perfect, where induction gives the first `r` conditions. {lean lines 914-922}

## About this proof
This is almost descent: for `V` killed by `p^♭`, the cohomology of the points `Hom(b, S^♭)` of a perfect `O^♭`-algebra `b` in tilts of tests, with coefficients `S^♭ ⊗ V ⊗ 𝔪`, is `b ⊗ V ⊗ 𝔪` in degree `0`. The proof climbs one condition at a time. A map `b → b′`, onto on points, for which the claim is already known, and v-descent, which says that being onto on points makes it a cover for these coefficients, reduce the next condition at `b` to one condition fewer on the fibre powers of `h_{b′}` over `h_b`. Those are again of the form `h_D` for perfect algebras `D`, so the induction, taken over all perfect algebras at once, closes. The hypothesis that `p^♭` kills `V` is used only by v-descent.

## Not opened
- The proofs of the lemmas listed under Uses.
- The definitions of tests, the tilt, fibre powers, comparisons and the cohomology of functors, beyond the words above.
