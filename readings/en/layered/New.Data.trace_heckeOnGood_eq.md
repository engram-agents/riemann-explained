## What this proof uses
- Standing assumptions: data `D`, with CM field `E`, rank `r`, level primes `p₀`, `p₁`, `M = p₀ p₁`, and at each infinite place the doubled parameter `l = 2ς` of the target; two hermitian spaces `V`, `V′` over `E` of rank `r`, whose forms at a chosen point are `diag(s)`, `diag(s′)` at the infinite places (one sign per row) and `1` at the finite places. {lean New.Data.paramW}
- The hypotheses: `l` has the gap of the data for the signs of `V` and for those of `V′`: at each infinite place its entries are distinct and congruent to `r − 1` modulo `2`, and two entries whose signs differ are at least twice the gap apart. {lean New.HCParam.HasGap}
- The good forms (3.2.485): the image of the idempotent `e₀` of the group algebra of `𝖦 = ∏ GL_r(𝔽_w)` on the forms of `V` of type `ς` fixed by the principal level at the chosen places `w` above `p₀`, `p₁` (the forms of principal level). {lean New.Data.goodForms}
- The Hecke algebra (4.2.15): the spherical Hecke operators away from `M`, that is, families `T` of operators `T_V` on the forms of principal level of every hermitian space `V` of rank `r`, all given by one spherical element of the group algebra away from `M`. {lean New.Data.heckeAlgebra}
- The action on good forms (4.2.34): each `T_V` preserves the good forms of `V`, and `T|_V` is its restriction to them. {lean New.Data.heckeOnGood}
- The good families of labels (3.2.210): families `c` of polynomials `c_w` over the residue fields at the chosen places `w` above `p₀`, `p₁`, whose tuple above each `p_i` is a good tuple of rank `r`; each has a label idempotent `e_c` in the group algebra of `𝖦`. {lean New.Data.goodTupleFamilies}
- The trace as a sum (4.2.45): if `l` has the gap for the signs of `V`, then `tr(T|_V)` on the good forms of `V` is `Σ_c tr(T_V e_c)` over the good families `c`, each trace taken on the forms of principal level, since `e₀` projects onto the good forms and is the sum of the `e_c`. {lean New.Data.trace_heckeOnGood_eq_sum}
- Equal traces family by family (4.2.46): if `l` has the gap for the signs of `V` and of `V′`, then for each good family `c` and each `T`, the operator `T e_c` has the same trace on the forms of principal level of `V` and of `V′`. Its test function is cuspidal at a chosen place where `c_w` is primitive. {lean New.Data.trace_mul_tupleIdem_eq}

## Proof
1. Write both traces as sums over the good families: `tr(T|_V) = Σ_c tr(T_V e_c)`, and the same for `V′`. {lean lines 274-274}
2. The two sums agree term by term: for each good family `c`, `T e_c` has the same trace on `V` and on `V′`. {lean lines 275-275}

## About this proof
A spherical Hecke operator away from `M` has the same trace on the good forms of any two such spaces, whose signs may differ, when the parameter has the gap of the data for both sets of signs. The spaces `Y₀, W₁, …, W_m` of the proof are such spaces: they share the group, the level and the parameter. The proof only splits the trace along the label idempotents of the good families (4.2.45) and compares the pieces (4.2.46). The work is in that comparison: for each family the test function is cuspidal at a chosen place where the family's polynomial is primitive, and a comparison of traces for test functions cuspidal at one split place gives the equality. The source calls this the analogue of the Jacquet–Langlands correspondence for a quaternion algebra ramified exactly at the real places, and cites Harris–Labesse (2004) and Labesse (2011). Its users deduce equal characteristic polynomials (4.2.48), equal multiplicities of each eigensystem (4.2.55), and equal dimensions of the good forms on `Y₀` and on each `W_j` (4.2.57).

## Not opened
- The proofs of the trace as a sum (4.2.45) and of the equal traces family by family (4.2.46), and the comparison of traces for a test function cuspidal at one split place.
- The definitions of good tuples, the label idempotents `e_c` and the spherical elements, beyond the words above.
