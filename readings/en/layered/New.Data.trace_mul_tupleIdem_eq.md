## What this proof uses
- Standing assumptions: data `D`, with CM field `E`, rank `r`, level primes `p₀`, `p₁`, `M = p₀ p₁`, and at each infinite place the doubled parameter `l = 2ς` of the target; two hermitian spaces `V`, `V′` over `E` of rank `r`, with signs `s`, `s′` at the infinite places. {lean New.Data.paramW}
- The hypotheses: `l` has the gap of the data for the signs of `V` and for those of `V′`; `T` is a spherical Hecke operator away from `M`; and `c` is a good family of labels (3.2.210), a polynomial `c_x` over the residue field at each chosen place `x` above `p₀`, `p₁`. {lean New.HCParam.HasGap} {lean New.Data.goodTupleFamilies}
- The conclusion: `T_V e_c` and `T_{V′} e_c` have the same trace, each on the forms of principal level, where `e_c` is the label idempotent of `c` in the group algebra of `𝖦 = ∏ GL_r(𝔽_x)`, acting through the principal representation (3.2.484). {lean New.tupleIdem} {lean New.Data.principalRep}
- The Hecke algebra (4.2.15): each `T` is given by one spherical element `α` away from `M`: on every hermitian space `V` of rank `r`, `T_V` acts on the forms of principal level as `α`. {lean New.Data.heckeAlgebra}
- Spherical elements (4.2.12, 4.2.13): `α` is spherical when its image in the group algebra of the finite adelic group keeps the vectors fixed by the principal level in every representation. {lean New.Data.sphericalAlgebra} {lean New.Data.mem_sphericalAlgebra}
- A primitive member (4.2.41, 3.2.175): every good family `c` has a member `c_x` that is a primitive polynomial: an irreducible label of degree `r` with a root that generates the units of the field with `|𝔽_x|^r` elements. {lean New.Data.exists_isPrimitivePolynomial} {lean New.IsPrimitivePolynomial}
- The lift (4.2.28, 4.2.30, 4.2.32): an element of the group algebra of `𝖦` acts on the forms of principal level through its lift, which replaces each group element by an integral lift that is `1` off `M`; the lift keeps the vectors fixed by the principal level in every representation. {lean New.Data.liftGroupAlgebra} {lean New.Data.coe_principalRep_asAlgebraHom_apply} {lean New.Data.liftGroupAlgebra_mem_universalLevelAlgebra}
- Bounds of the data (1.3.144): if a natural number is at most `exp u`, another is at least `exp u′`, and `u < u′`, the first is at most the second; its two uses here give `2 ≤ r` and a gap of the data of at least `500 r³ + 10 r⁵`. {lean New.Data.nat_le_of_hasLogBound}
- An even number of infinite places (1.3.271): `E` has an even number of infinite places. {lean New.Data.f_even}
- A smaller gap: a gap of at least `h` is a gap of at least every `h′ ≤ h`. {lean New.HCParam.HasGap.mono}
- The chosen places (3.2.307): the chosen places are pairwise distinct, and none is the conjugate of one of them; in particular each is split. {lean New.Data.isConjApart_chosenPlace}
- Cuspidal at a primitive place: for such places and a family whose member at `x` is an irreducible label of degree `r`, each `b` in the finite adelic group algebra, times the lifted label idempotent, convolved (`⋆ 1_K`) with the indicator of the kernel `K` of reduction at those places, is cuspidal at `x`: its translates sum to zero over each coset of each proper radical. {lean New.isCuspidalAt_convIndicator_tupleIdem} {lean New.IsCuspidalAt}
- The comparison of traces at one cuspidal place: let `E` contain the `5040`th roots of unity and have an even number of infinite places, `V`, `V′` have rank `r ≥ 2`, and `l` be a doubled parameter with gap at least `500 r³ + 10 r⁵` for both sets of signs. Operators acting as `F` on the forms of parameter `l` and level `K` of `V` and of `V′` have equal traces under the conditions of the next line. {lean New.trace_eq_of_isCuspidalAt}
- Its conditions: `F` keeps the vectors fixed by the level `K` in every representation, and `F ⋆ 1_K` is cuspidal at a split place. {lean New.trace_eq_of_isCuspidalAt}

## Proof
1. Write `T` through a spherical element `α` (4.2.15), and take a chosen place `x` where `c_x` is primitive (4.2.41). {lean lines 245-249}
2. Let `F = α · lift(e_c)`, with `α` read in the group algebra of the finite adelic group. `F` keeps the vectors fixed by the principal level in every representation, as `α` is spherical and the lift keeps them; on every space, `T_V e_c` acts on the forms of principal level as `F`. {lean lines 250-258}
3. The bounds of the data give `2 ≤ r` and a gap of the data of at least `500 r³ + 10 r⁵`. {lean lines 259-261}
4. `F ⋆ 1_K`, `K` the principal level, is cuspidal at `x`, which is split, as `c_x` is an irreducible label of degree `r`. {lean lines 262-264}
5. The comparison of traces at one cuspidal place, with `E`'s even number of infinite places (1.3.271) and the gap of `l` lowered to `500 r³ + 10 r⁵` for both sets of signs, gives the equality. {lean lines 265-266}

## About this proof
This is the comparison behind equal traces on good forms (4.2.47), one good family at a time. The label idempotent `e_c` turns the Hecke operator into one test function `F`, the same on every space. Where the family's polynomial `c_x` is primitive, it makes that test function cuspidal at `x`, a split chosen place. A comparison of traces for test functions cuspidal at one split place, valid when the parameter's gap is large for both sets of signs, then gives the same trace on the two spaces, whose signs may differ. Its user sums these over the good families (4.2.47).

## Not opened
- The proofs of the primitive member (4.2.41), of the lift keeping the level's vectors (4.2.32), of cuspidality at a primitive place and of the comparison of traces at one cuspidal place.
- The definitions of the label idempotents, the principal representation, cuspidal test functions and the convolution with a level's indicator, beyond the words above.
