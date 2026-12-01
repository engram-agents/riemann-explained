## What this proof uses
- Standing assumptions: admissible data `D` and a lift index `j`; the hermitian space `W_j` of lift `j` and the definite space `V°`; the good forms on `W_j` (3.2.485). {lean New.Data.goodForms}
- The conclusion (6.2.366): the period lift `Θ°` (6.2.362) is injective on the good forms on `W_j`. {lean New.Rows.periodLift_injective} {lean New.Rows.periodLift}
- The period lift (6.2.362, 6.2.303): `Θ° = c′_1 glue_1* Θ_1`, a linear map from the good forms on `W_j` to tuples of forms on `V°`, one copy `ζ_i` for each choice `i` (6.2.100). {lean New.Rows.periodLift} {lean New.Data.FormTuples} {lean New.Data.ChoiceIndex}
- Its inner products (6.2.363): for a good form `y` and a tuple `η`, `⟨η, Θ° y⟩ = Σ_i c°_i ∫ y(g) F_i(g) ⟨η_i, θ°(g, ·)⟩ dg`, the integral over the adelic group `U(W_j)` modulo its rational points, with `F_i` the function of the choice `i` (6.2.101). {lean New.Rows.inner_periodLift} {lean New.Data.choiceFn}
- The pairing (6.2.294): `⟨ζ, θ°(g, ·)⟩` pairs a form `ζ` on `V°` with the theta kernel `θ°` of `(W_j, V°)`; by its definition, a sum over classes of a term built from the conjugate of `ζ` there, it is `0` for the zero form. {lean New.Data.thetaKernelPairing}
- The constants (6.2.359, 6.2.360): each `c°_i` is a nonzero number that does not depend on the twist. {lean New.Rows.glueFactor} {lean New.Rows.glueFactor_ne_zero}
- Products span (6.2.297): a good form `y` on `W_j` with `∫ y(g) F_i(g) ⟨ζ, θ°(g, ·)⟩ dg = 0` for every choice `i` and every form `ζ` on `V°` is `0`. {lean New.Data.eq_zero_of_integral_choiceFn_thetaKernelPairing}

## Proof
1. `Θ°` is linear, so take `y` with `Θ° y = 0` and show `y = 0`; by products span (6.2.297), it suffices to show `∫ y(g) F_i(g) ⟨ζ, θ°(g, ·)⟩ dg = 0` for each choice `i` and form `ζ`. {lean lines 1070-1071}
2. Fix `i` and `ζ`, and test `Θ° y` against the tuple `η` that is `ζ` in the copy `i` and `0` in the others (6.2.363). {lean lines 1073-1075}
3. As `Θ° y = 0`, the left side is `0`; on the right, the copies `i′ ≠ i` of `η` are `0`, so their pairings vanish, and only `c°_i ∫ y(g) F_i(g) ⟨ζ, θ°(g, ·)⟩ dg` is left. {lean lines 1077-1078}
4. As `c°_i ≠ 0` (6.2.360), the integral is `0`. {lean lines 1080-1080}

## About this proof
This shows that the period lift `Θ°` loses nothing. A tuple concentrated in one copy `i` picks out, in the inner product with `Θ° y`, the single integral `c°_i ∫ y F_i ⟨ζ, θ°(g, ·)⟩`, and the constant `c°_i` is not `0`. So `Θ° y = 0` makes all these integrals vanish, and products span (6.2.297) then gives `y = 0`. The analytic work is in products span; this proof only isolates one copy at a time. Its users show that the twist factor is not `0` (6.2.367) and prove the comparison-operator property (6.1.54), whose positive definite form needs `Θ°` injective.

## Not opened
- The proofs of products span (6.2.297) and of the formula for the inner products (6.2.363).
- The definitions of the gluing map, the theta lift `Θ_1`, the twist factor `c′_1`, the functions `F_i`, the theta kernel and the choices, beyond the words above.
