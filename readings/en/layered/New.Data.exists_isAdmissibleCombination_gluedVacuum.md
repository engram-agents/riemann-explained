## What this proof uses
- Standing assumptions: admissible data `D` with `m = 2ϱ + 2` lifts, spaces `X_j` of the upper chain and `Y_k` of the lower chain; `B` the residue matrix count; the translations `u`, tuples of finite adelic matrices `u_j`, one for each edge `X_j → X_(j+1)`. {lean New.Data.Translations} {lean New.Data.residueMatrixCount}
- The conclusion (3.3.324): one number `C` serves every tame character `ϑ` and every tuple `y` of points of the unitary groups of the `Y_k` integral away from `q`, `q` the product of the norms of the places of the modulus of `ϑ`, as on the next line. {lean New.Data.exists_isAdmissibleCombination_gluedVacuum}
- Its combination: the pure tensor of the evaluated data at `y` for `i ≤ ϱ` is an admissible combination of the `C · gluedVacuum u`, `u` admissible for `q`, with denominator `B^(2m)` away from `q` and, if the modulus is empty, size `1`. {lean New.Data.evaluatedDatum} {lean New.Data.admissibleTranslations}
- Admissible translations (3.2.448): for `q`, the translations that become integral at the places prime to `q` after multiplication by a fixed number (the conjugate of `π_M`, the integer of `E` whose prime divisors are the chosen places). {lean New.Data.admissibleTranslations}
- Admissible combinations (3.3.39, 3.3.17): `z` is one of the `v u`, `u ∈ A`, with denominator `δ` away from `q` and size `S` under a condition `p` if `z = Σ r u · v u` over finitely many `u ∈ A`, each `δ · r u` integral at the primes prime to `q` and, if `p` holds, `Σ |σ(r u)| ≤ S` for every automorphism `σ` of `ℂ`. {lean New.Seesaw.IsAdmissibleCombination} {lean New.Seesaw.IsAdmissibleCoeffs}
- The glued vacuum (3.2.451, 3.2.447, 3.2.443): `gluedVacuum u` is the pure tensor, over `i ≤ ϱ`, of the gluing for the double lift `X_(2i) → X_(2i+1) → X_(2i+2)` of the integral vacua of its two edges, translated by `u_(2i)` and `u_(2i+1)`. {lean New.Data.gluedVacuum} {lean New.Data.gluedDoubleLiftDatum} {lean New.Data.translateDatum}
- Each double lift (3.3.323, 3.3.258): for each `i ≤ ϱ` some `C_i` has, for every `ϑ` and every tuple `y` of points integral away from `q`: the evaluated datum `i` at `y` is an admissible combination of the `C_i` times the glued translates of the two vacua by pairs admissible for `q`, with denominator `B⁴` and, if the modulus is empty, size `1`. {lean New.Data.exists_isAdmissibleCombination_evaluatedDatum} {lean New.Seesaw.gluedTranslate}
- Pure tensors (3.3.52): if each `f_i`, `i < r`, is an admissible combination of vectors indexed by pairs in `A_(2i) × A_(2i+1)`, with denominator `δ` and size `S`, then the pure tensor of the `f_i` is one of the pure tensors of those vectors, over the families with each entry in its `A_j`, with denominator `δ^r` and size `|S|^r`. {lean New.Seesaw.IsAdmissibleCombination.pure}
- The scales (2.4.67, 2.4.65): the integral vacuum of an edge is a fixed nonzero number `λ_j`, a power of the vacuum scale, times its vacuum. {lean New.Parameters.intVacuum} {lean New.Parameters.vacuumScale}
- The number of lifts (3.2.446): `m = 2ϱ + 2`. {lean New.Data.m_eq_two_mul_varrho_add_two}

## Proof
1. For each `i ≤ ϱ` take `C_i` from each double lift (3.3.323). {lean lines 544-547}
2. A translated integral vacuum is `λ_j` times the translated vacuum, so with `c_i = C_i / (λ_(2i) λ_(2i+1))`, `C_i` times the glued translate of the vacua by `(u_(2i), u_(2i+1))` is `c_i` times the gluing of the translated integral vacua. {lean lines 548-558}
3. Hence the pure tensor of these, over `i ≤ ϱ`, is `∏ c_i` times `gluedVacuum u`. {lean lines 559-561}
4. Take `C = ∏_(i ≤ ϱ) c_i`. The pure tensors (3.3.52) of the `ϱ + 1` combinations of step 1 run over the translations admissible for `q`, with denominator `(B⁴)^(ϱ+1) = B^(2m)`, as `m = 2ϱ + 2`, and size `1`; by step 3 their vectors are the `C · gluedVacuum u`. {lean lines 562-573}

## About this proof
This writes the pure tensor of the evaluated data, one factor for each double lift of the lower chain, as a combination of translated glued vacua of the upper chain, with denominator `B^(2m)` at the primes not dividing `q` and, for the empty modulus, total size `1`. The work is in each double lift (3.3.323), which writes one evaluated datum through the glued translates of two vacua. This proof tensors these `ϱ + 1` combinations (3.3.52) and moves the constants: the glued vacuum is built from the integral vacua, which differ from the vacua by the fixed scales `λ_j`. Its user is the seesaw datum as a combination (3.3.410).

## Not opened
- The proofs of each double lift (3.3.323) and of the pure tensors (3.3.52).
- The definitions of the evaluated data, the gluing over simple poles, the vacua and the admissible translations, beyond the words above.
