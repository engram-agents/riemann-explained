## What this proof uses
- Standing assumptions: `O^♭` is the tilt of the ring of integers `O_C` of `C_p`, the inverse limit of `O_C/p` along `y ↦ y^p`; `p^♭` is its element `ξ mod p`, and `𝔪` its maximal ideal. `V` is an `O^♭`-module killed by `p^♭`. {lean New.Variety.isAcyclicOnPerfect_almostCoeff} {lean New.Period.OFlat} {lean New.Variety.pFlat} {lean New.Variety.MaxIdealFlat}
- Tests and tilts: a `p`-adic test `S` is a non-empty family of cells with a ring map from `O_C` to their product. The functor `tilt` sends `S` to its tilt `S^♭` as a commutative `O^♭`-algebra; `perfectTilt` sends it to the same ring as a perfect `O^♭`-algebra, one on which `y ↦ y^p` is bijective. {lean New.Variety.PadicTest} {lean New.Variety.PadicTest.tilt} {lean New.Variety.PadicTest.perfectTilt} {lean New.Variety.PerfectAlg}
- The coefficients: `almostCoeff V` sends a commutative `O^♭`-algebra `B` to `B ⊗ V ⊗ 𝔪`, tensor products over `O^♭`, read as abelian groups. {lean New.Variety.almostCoeff} {lean New.Variety.moduleCoeff}
- Acyclic at `b` along `φ` (`IsAcyclicAt`): restriction along `φ`, from the cohomology of `Hom(b, –)` with coefficients `F` to that of the points `Hom(b, φ –)` with coefficients `F ∘ φ`, is bijective in every degree. So the points have cohomology `F(b)` in degree `0` and none above. {lean New.Variety.IsAcyclicAt} {lean New.Variety.Comparison.restrict}
- Acyclic on perfect algebras (`IsAcyclicOnPerfect`): `F`, on all commutative `O^♭`-algebras, is acyclic along `tilt` at every commutative `O^♭`-algebra `b` that is perfect. {lean New.Variety.IsAcyclicOnPerfect}
- Almost descent (`isAcyclicAt_perfectTilt`): for `V` killed by `p^♭`, the coefficients `almostCoeff V`, restricted to perfect algebras, are acyclic along `perfectTilt` at every perfect `O^♭`-algebra. {lean New.Variety.isAcyclicAt_perfectTilt}
- Precomposition (`precomp_of_bijective`): if a comparison is bijective along a map `u` of point functors, and `ε` is a map of functors that is bijective at every object, then it is bijective along `ε` followed by `u`. {lean New.Variety.Comparison.IsBijective.precomp_of_bijective}
- Transfer (`transfer`): take two comparisons into the same coefficients `G`, one from `F` at `B` along `u`, the other from `F′` at `B′` along `v`, with `u` and `v` from one functor `Y`. If a bijection `F(B) → F′(B′)` matches, at every point `y` of `Y`, the two maps `y` induces into `G`, bijectivity along `u` gives it along `v`. {lean New.Variety.Comparison.IsBijective.transfer}

## Proof
1. Fix a commutative `O^♭`-algebra `b` that is perfect. {lean lines 930-930}
2. For each test `S`, let `ε` send a map of algebras `b → S^♭` to the same map, read as a map of perfect algebras. It is a bijection at every test, as perfect algebras form a full subcategory. {lean lines 931-932}
3. Almost descent at `b`, as a perfect algebra, gives bijectivity along the identity of the points `Hom(b, S^♭)`. Precomposition with `ε` makes it bijective along `ε`. {lean lines 933-933}
4. Transfer, with the identity of `b ⊗ V ⊗ 𝔪` as the bijection and the two comparisons agreeing by definition, gives bijectivity along the identity for `tilt` on all commutative algebras. That is acyclicity at `b`. {lean lines 933-934}

## About this proof
This lemma restates almost descent in the form its six users need, among them the period map and the finiteness of `p`-adic cohomology. Almost descent is stated in the category of perfect `O^♭`-algebras; the users state acyclicity among all commutative `O^♭`-algebras. Nothing has to be computed to pass between the two. A perfect algebra has the same maps to a tilt in either category, because perfect algebras form a full subcategory, and the coefficients take the same value `b ⊗ V ⊗ 𝔪` at `b`. So the proof only re-indexes the comparison: first along that bijection of points, then by transfer with the identity. It passes the hypothesis that `p^♭` kills `V` to almost descent and uses it nowhere else.

## Not opened
- The proofs of almost descent, of precomposition and of transfer.
- The definitions of tests, cells, the tilt and the cohomology of functors, beyond the words above.
