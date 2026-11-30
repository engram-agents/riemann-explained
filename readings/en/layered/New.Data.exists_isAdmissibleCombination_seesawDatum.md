## What this proof uses
- Standing assumptions: admissible data `D` with `m = 2ϱ + 2` lifts; `B` the residue matrix count, a power of the principal level; the translations, tuples of finite adelic matrices, one for each lift, and the glued vacuum `gluedVacuum u`, the tensor of the integral vacuum data translated by `u`. {lean New.Data.residueMatrixCount} {lean New.Data.gluedVacuum}
- The conclusion (3.3.410): one number `C` serves every tame character `ϑ`, as on the next line. {lean New.Data.exists_isAdmissibleCombination_seesawDatum}
- Its combination: with `q` the product of the norms of the places of the modulus of `ϑ`, the tensor `φ_ϑ` is an admissible combination of the `C · gluedVacuum u`, `u` admissible for `q`, with denominator `B^(2m)` away from `q` and, if the modulus is empty, size `B^(2ϱ+2)`. {lean New.Data.seesawDatum} {lean New.Data.admissibleTranslations}
- Admissible combinations (3.3.39, 3.3.17): `z` is one of the `v u`, `u ∈ A`, with denominator `δ` away from `q` and size `S` under a condition `p` if `z = Σ r u · v u` over finitely many `u ∈ A`, each `δ · r u` integral at the primes prime to `q` and, if `p` holds, `Σ |σ(r u)| ≤ S` for every automorphism `σ` of `ℂ`. {lean New.Seesaw.IsAdmissibleCombination} {lean New.Seesaw.IsAdmissibleCoeffs}
- The tensor `φ_ϑ` (3.3.407, 3.3.405, 3.3.383): the weighted cut sum, over the cuts of the `2ϱ + 2` outer variables of the lower chain, of the evaluated tensor, the pure tensor of the evaluated data of the double lifts at representatives of the classes. {lean New.Data.seesawDatum} {lean New.Data.evaluatedTensor} {lean New.Data.cutSum}
- At the classes of points (3.3.406): at the classes of a tuple `y`, the evaluated tensor is the pure tensor of the evaluated data at `y`. {lean New.Data.evaluatedTensor_mk}
- The cut sum as a combination (3.3.388): for `k ≤ 2ϱ + 2` and any function `F` of classes, the cut sum to `k` of `F` is an admissible combination of the values of `F` at the classes of the tuples of points integral away from `q`, with denominator `1` and, if the modulus is empty, size `B^k`. {lean New.Data.isAdmissibleCombination_cutSum}
- The glued vacuum (3.3.324, 3.3.161): some `C` has, for every `ϑ` and every tuple `y` of points integral away from `q`: the pure tensor of the evaluated data at `y` is an admissible combination of the `C · gluedVacuum u`, `u` admissible for `q`, with denominator `B^(2m)` and, if the modulus is empty, size `1`. {lean New.Data.exists_isAdmissibleCombination_gluedVacuum} {lean New.Data.evaluatedDatum}
- Substitution (3.3.43): if `z` is a combination of the `v u`, `u ∈ A`, with denominator `δ` and size `S`, and each such `v u` is one of the `v′ y`, `y ∈ A′`, with denominator `δ′` and size `S′`, then `z` is one of the `v′ y` with any denominator divisible by `δ δ′` and any size at least `S |S′|` when `p` holds. {lean New.Seesaw.IsAdmissibleCombination.bind}

## Proof
1. Take `C` from the glued vacuum (3.3.324). {lean lines 598-599}
2. For every tuple `y` of points integral away from `q`, the evaluated tensor at the classes of `y` is an admissible combination of the `C · gluedVacuum u` with denominator `B^(2m)` and size `1`, by 3.3.406 and 3.3.324. {lean lines 602-606}
3. `φ_ϑ` is the cut sum to `2ϱ + 2` of the evaluated tensor, a combination of its values at those classes with denominator `1` and size `B^(2ϱ+2)` (3.3.388); substitution with step 2 gives the claim, as `B^(2m)` divides `B^(2m)` and `B^(2ϱ+2) · 1 ≤ B^(2ϱ+2)`. {lean lines 607-608}

## About this proof
This writes the tensor of finite data `φ_ϑ` of the seesaw identity as a controlled combination of translated vacuum data: its denominators away from the modulus are at most a fixed power `B^(2m)`, and for the empty modulus its coefficients have total size at most `B^(2ϱ+2)`. The work is in the two inputs: the cut sum is a combination of its terms with integral weights (3.3.388), and each term, a pure tensor of evaluated data, is a combination of glued vacuum data (3.3.324). This proof only composes them by substitution. Its user is the seesaw identity (3.3.411), where the combination becomes the chain datum.

## Not opened
- The proofs of the glued vacuum combination (3.3.324), of the cut sum as a combination (3.3.388) and of substitution (3.3.43).
- The definitions of the evaluated data, the vacuum data, the admissible translations and the cuts, beyond the words above.
