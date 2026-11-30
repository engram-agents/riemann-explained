## What this proof uses
- Standing assumptions: admissible data `D` with `m` lifts, `f` infinite places and size parameter `b`; a lift index `j`; for each twist `ϑ` the theta lift `Θ_ϑ` of the good forms on `W_j` to the forms on `V_j`. {lean New.Data.goodLift}
- The operator (6.1.42): `U_ϑ = #GL(rt) hk² glue_ϑ glue_ϑ*` on the forms on `V_j`, with `glue_ϑ` the map that builds a form on `V_j` from a tuple of forms on `V°`, `#GL(rt)` the order of the chosen group and `hk` the hook number of the weight of the forms on `V°`. {lean New.Data.comparisonOp} {lean New.Data.chosenGroupOrder}
- The conclusion (6.1.41): the `U_ϑ` form a comparison operator, that is, they meet the five clauses of the next two lines, with `ρ_ϑ = heckeValueProd j ϑ / heckeValueProd j 1` (6.2.240). {lean New.Data.IsComparisonOperator} {lean New.Data.heckeValueProd}
- Its first clauses: `ρ_ϑ ≠ 0`; some `U°` on the good forms on `W_j`, positive definite and independent of `ϑ`, has `⟨Θ_ϑ y′, U_ϑ Θ_ϑ y⟩ = ρ_ϑ ⟨y′, U° y⟩` for every `ϑ`, `y′`, `y`. {lean New.Data.IsComparisonOperator}
- Its last clauses: `U_ϑ` takes lifts to forms orthogonal to the false lifts; keeps forms integral at every `ι : ℂ → ℂ_l` for every prime `l` prime to `N(ϑ)`, the product of the norms of the places of `ϑ`; and `U_1` multiplies the squared norm at every automorphism `σ` of `ℂ` by at most `exp(3 f m b log² b)²`. {lean New.Data.IsComparisonOperator}
- The ratio (6.1.43): `ρ_ϑ = |c′_1|² / |c′_ϑ|²`, with `c′_ϑ` the twist factor (6.2.327), the scalar, nonzero by 6.2.367, for which `c′_ϑ glue_ϑ* Θ_ϑ` does not depend on `ϑ`. {lean New.Data.heckeValueProd_div_eq} {lean New.Rows.twistFactor_ne_zero}
- The period lift (6.2.362, 6.2.366): `Θ° = c′_1 glue_1* Θ_1`, the common map; it is injective. {lean New.Rows.periodLift} {lean New.Rows.periodLift_injective}
- The pairing (6.1.45): `⟨Θ_ϑ y′, U_ϑ Θ_ϑ y⟩ = #GL(rt) hk² / |c′_ϑ|² · ⟨Θ° y′, Θ° y⟩`. {lean New.Data.inner_goodLift_comparisonOp}
- No false lifts (6.1.46): the image under `U_ϑ` of a lift is orthogonal to the false lifts. {lean New.Data.isOrthogonalToFalseLifts_comparisonOp}
- Integrality (6.1.51): for `l` prime to `N(ϑ)` and `ι : ℂ → ℂ_l`, `U_ϑ` takes forms integral at `ι` to forms integral at `ι`. {lean New.Data.comparisonOp_mem_integralForms}
- The norm bound (6.1.53): `(U_1 φ)` has squared norm at each automorphism `σ` of `ℂ` at most `exp(3 f m b log² b)²` times that of `φ`. {lean New.Data.normSqAt_comparisonOp_le}

## Proof
1. The ratio is `|c′_1|² / |c′_ϑ|²` (6.1.43), and the twist factors are nonzero, so `ρ_ϑ ≠ 0`. {lean lines 556-556}
2. Take `U° = s Θ°* Θ°` with `s = #GL(rt) hk² / |c′_1|² > 0`. {lean lines 557-562}
3. `U°` is positive definite: for `y ≠ 0`, `⟨y, U° y⟩ = s ‖Θ° y‖² > 0`, as `Θ°` is injective. {lean lines 563-567}
4. By the pairing (6.1.45) and the ratio (6.1.43), both sides of the identity are `#GL(rt) hk² / |c′_ϑ|² · ⟨Θ° y′, Θ° y⟩`. {lean lines 568-572}
5. The last three clauses are 6.1.46, 6.1.51 and 6.1.53. {lean lines 573-575}

## About this proof
This shows that the operators `U_ϑ = #GL(rt) hk² glue_ϑ glue_ϑ*` compare the twisted lifts with the untwisted one. The work is in the seesaw identity behind the pairing (6.1.45): `glue_ϑ*` takes the lift at `ϑ` to a fixed map `Θ°`, up to the twist factor `c′_ϑ`, and the ratio of Hecke values is `|c′_1|² / |c′_ϑ|²`. So the pairing of two lifts through `U_ϑ` is that ratio times a positive definite form that does not depend on the twist. The other clauses, no false lifts, integrality away from `N(ϑ)` and the norm bound at the trivial twist, are proved beside it. Its user bounds the height of the ratio of lift determinants (6.1.63).

## Not opened
- The proofs of the pairing (6.1.45), the ratio (6.1.43), the three last clauses (6.1.46, 6.1.51, 6.1.53) and the injectivity of `Θ°`.
- The definitions of the gluing map, the twist factor, the false lifts and the integral forms, beyond the words above.
