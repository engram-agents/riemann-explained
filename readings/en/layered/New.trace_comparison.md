## What this proof uses
- Standing assumptions: a CM field `E` containing the 5040th roots of unity, with an even number of infinite places; `n` nonempty with `r = #n ≥ 2`; hermitian spaces with a point `V`, `V′` over `E` of rank `r` with signs `s`, `s′`; a family `l` of doubled Harish-Chandra parameters, one for each infinite place.
- The hypotheses: at every infinite place `l` has large gap `10 r⁵` for the signs `s` and for the signs `s′`; `K` is a level and `F` an element of the group algebra of the finite adelic group; the test function `F ⋆ 1_K` is as on the next line. {lean New.HCParam.HasLargeGap} {lean New.IsLevel} {lean New.convIndicator}
- Large gap `10 r⁵`: the entries of `l` are distinct and of the parity of `r − 1`, and entries of `l/2` at two indices of opposite signs differ by at least `500 r³ + 10 r⁵`. {lean New.HCParam.HasLargeGap}
- Its test function: `F ⋆ 1_K` is cuspidal at a split place `w`, and every element of its support is integral at a place `w′` with `0` a simple root of its characteristic polynomial modulo `w′`. {lean New.IsCuspidalAt} {lean New.HasSimpleZero}
- The conclusion: operators `T`, `T′` that act as `F` on the forms of parameter `l` and level `K` on `V` and on `V′` have the same trace. {lean New.trace_comparison} {lean New.levelSpace} {lean New.typeKernel}
- Cusp kernels: by the gap, `typeKernel l s`, the product of the discrete series kernels at the infinite places, is a cusp kernel of order `10 r⁵`; the same for `s′`. {lean New.isCuspKernel_typeKernel} {lean New.IsCuspKernel}
- The geometric side: for a cusp kernel of order `B ≥ 13 r³` and a test function, the integral over `[G]` of the sum of the kernel at the conjugates of the rational points; its part at a polynomial `R` keeps only the rational points of characteristic polynomial `R`. {lean New.Space.geometricSide}
- The trace as a geometric side: for a cusp kernel of order `B ≥ 13 r³`, a level `K` and `T` acting as `F` on the forms of level `K`, `vol K` times the trace of `T` is the geometric side at `F ⋆ 1_K` over all polynomials. {lean New.Space.volume_mul_trace_eq}
- Summing over polynomials: the geometric side over all polynomials is the convergent sum over the polynomials `R` of its parts at `R`. {lean New.Space.hasSum_geometricSide}
- Elliptic terms: for `R` irreducible with all its roots `z_(w, i)` at the infinite places on the unit circle, some number `c`, which may depend on `R`, the roots and the test function, does not depend on the space, its signs or `l`, and gives the part at `R` as on the next line. {lean New.Space.exists_geometricSide_singleton_eq}
- Their value: for every space and every `l` with large gap `10 r⁵` whose kernel is a cusp kernel of order `B`, the part at `R` is `c` times the product over the infinite places of the conjugate character of the lowest type of `l`, for the compact form, at the diagonal torus of the `z_(w, i)`. {lean New.Space.exists_geometricSide_singleton_eq}
- Roots off the circle: for a cusp kernel of order `B ≥ 13 r³`, any test function and `R` irreducible with some root at some infinite place off the unit circle, the part at `R` is `0`. {lean New.Space.geometricSide_singleton_eq_zero_of_norm_ne_one}
- Polynomials that are not irreducible: for a cusp kernel of order `B ≥ 13 r³` and a test function cuspidal at a split place `w` whose support is integral at `w′` with `0` a simple root of the characteristic polynomial modulo `w′`, the part at an `R` that is not irreducible is `0`. {lean New.Space.geometricSide_singleton_eq_zero}

## Proof
1. By the gap, `typeKernel l s` and `typeKernel l s′` are cusp kernels of order `10 r⁵`, which is at least `13 r³` as `r ≥ 2`. {lean lines 683-687}
2. For each polynomial `R`, the parts at `R` on `V` and on `V′` agree. {lean lines 688-700}
   1. If `R` is irreducible with all roots on the unit circle, both are `c` times the same product, which depends only on `l` and the roots. {lean lines 690-695}
   2. If `R` is irreducible with a root off the circle, both are `0`. {lean lines 696-698}
   3. If `R` is not irreducible, both are `0`, by the cuspidality at `w` and the simple zero at `w′`. {lean lines 699-700}
3. So `vol K` times the trace of `T` is the geometric side on `V`, the sum over `R` of its parts; this is the same sum on `V′`, that is `vol K` times the trace of `T′`; as `vol K > 0`, the traces agree. {lean lines 701-708}

## About this proof
This is the comparison of traces: two hermitian spaces of the same rank over `E`, with possibly different signs, give the same trace to a cuspidal test function on the forms of a fixed type at the infinite places. Both traces are geometric sides of the trace formula, sums over the characteristic polynomials `R` of the rational points. The cuspidal place and the simple-zero place remove the `R` that are not irreducible, a root off the unit circle removes an irreducible `R`, and what is left, the elliptic part, is a number independent of the space times characters of the lowest types for the compact form, which do not see the signs. This proof only sorts the polynomials into these three cases. Its user is the equality of traces for a cuspidal test function (trace_eq_of_isCuspidalAt).

## Not opened
- The proofs of the three cases (elliptic terms, roots off the circle, reducible polynomials), of the trace as a geometric side and of the cusp kernels.
- The definitions of the geometric side, the discrete series kernels and the cuspidal condition, beyond the words above.
