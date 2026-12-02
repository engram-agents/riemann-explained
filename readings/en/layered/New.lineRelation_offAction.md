## What this proof uses
- Standing assumptions: a CM field `E`, a finite index set `n` and the group `G_f` of finite adelic points of the unitary group; a split place `w`, whose residue field has `q` elements; a level `K` and an index `i`; a representation `ρ` of `G_f` on a complex inner product space. {lean New.lineRelation_offAction}
- The hypotheses: `K` contains the maximal compact subgroup at `w`; `ρ` is unitary; `F` is an element of the group algebra `ℂ[G_f]` that, acting through its part off `w`, keeps the vectors fixed by the parts off `w` of the elements of `K`. {lean New.lineRelation_offAction} {lean New.maxCompactAt} {lean New.offRep} {lean New.levelAlgebra}
- The cut level: `K′` is the part of `K` whose component at `w` lies in the stabiliser `J` in `GL_n(𝒪_w)` of the line of `e_i` modulo `w`; `J` lies in `GL_n(𝒪_w)`. {lean New.cutLevel} {lean New.lineStabilizer} {lean New.lineStabilizer_le_localIntGL}
- The operators at level `K′`: `A` is the action of `F` through its part off `w`; `T⁺` and `T⁻` are the actions at `w` of the double-coset sums of `J` for `diag(ϖ, 1, …, 1)`, `ϖ` a uniformiser at `w`, and its inverse, which keep the `J`-fixed vectors; `P` is the mean over `GL_n(𝒪_w)`, from level `K′` to level `K`, followed by the inclusion back into level `K′`. {lean New.offAction} {lean New.raiseAt} {lean New.lowerAt} {lean New.meanAt} {lean New.cutInclusion}
- The line relation (`LineRelation δ c A T⁺ T⁻ P`): `δ > 0`, `c > 0`, `P` is idempotent, `T⁻` is the adjoint of `T⁺`, `T⁺ T⁻ = δ (1 + c P)`, and `A` commutes with `T⁺` and with `T⁻`. {lean New.LineRelation}
- The conclusion: the line relation holds with `δ = q^(|n| − 2)` (an integer power) and `c = q^|n| − 1`. {lean New.lineRelation_offAction}
- The residue field (`one_lt_q`): `q > 1`. {lean New.FinPlace.one_lt_q}
- Vectors of the cut level (`mem_levelSpace_cutLevel_iff`): for `K` and `J` as above, a vector is fixed by `K′` exactly when it is fixed by the parts off `w` of the elements of `K` and by `J` acting at `w`. {lean New.mem_levelSpace_cutLevel_iff}
- The mean keeps level `K` (`meanAt_comp_cutInclusion`): for `K` as above, the mean, after the inclusion of the vectors of level `K` into those of level `K′`, is the identity. {lean New.meanAt_comp_cutInclusion}
- The operators are restrictions: for `K` as above, `T⁺` and `T⁻` at level `K′` act as the operators `T⁺`, `T⁻` of the representation at `w`, and `P` acts as the mean over `GL_n(𝒪_w)`. {lean New.coe_raiseAt_apply} {lean New.coe_lowerAt_apply} {lean New.coe_cutInclusion_meanAt_apply}
- Adjointness at `w` (`inner_lineRaise`): in a unitary representation of `GL_n` of the local field at `w`, on the vectors fixed by `J`, `T⁻` is the adjoint of `T⁺`. {lean New.inner_lineRaise}
- The product at `w` (`lineRaise_lineLower`): for a vector `y` fixed by `J`, `T⁺ T⁻ y = q^(|n| − 2) (y + (q^|n| − 1) P_w y)`, `P_w` the mean over `GL_n(𝒪_w)`. {lean New.lineRaise_lineLower}
- The two actions commute (`commute_offAction_localAction`): for `K` and `J` as above, at the cut level, the action through its part off `w` of an element like `F` commutes with the action of an element of the group algebra at `w` that keeps the `J`-fixed vectors. {lean New.commute_offAction_localAction}

## Proof
1. `q > 1`. {lean lines 318-318}
2. A vector of level `K′` is fixed by `J` acting at `w`, by the description of vectors of the cut level. {lean lines 319-321}
3. The seven conditions of the line relation; 3.1 and 3.5 take two each. {lean lines 322-322}
   1. `δ = q^(|n| − 2) > 0` as `q > 0`, and `c = q^|n| − 1 > 0` as `q > 1` and `|n| ≥ 1`, since `n` contains `i`. {lean lines 323-324}
   2. `P` is idempotent: `P P` applies the mean, the inclusion, the mean and the inclusion in turn; the middle pair, the inclusion followed by the mean, is the identity, as the mean keeps level `K`. {lean lines 325-327}
   3. `T⁻` is the adjoint of `T⁺`: the representation at `w` is unitary, as `ρ` is, and the vectors of level `K′` are fixed by `J` (step 2), so adjointness at `w` applies, with `T⁺`, `T⁻` acting as the operators at `w`. {lean lines 328-330}
   4. `T⁺ T⁻ = δ (1 + c P)`: at a vector of level `K′`, fixed by `J` (step 2), this is the product at `w`, with `T⁺`, `T⁻` and `P` acting as the operators at `w` and the mean over `GL_n(𝒪_w)`. {lean lines 331-334}
   5. `A` commutes with `T⁺` and with `T⁻`, since they are actions at `w` of elements that keep the `J`-fixed vectors. {lean lines 335-337}

## About this proof
This shows that the operators on the vectors of level `K′` satisfy the line relation with the constants of the local computation. The level `K′` is cut from `K` by the stabiliser of a line at the split place `w`. The operators are the action `A` of an element through its part off `w`, the operators `T⁺`, `T⁻` of that stabiliser, and the mean `P` over `GL_n(𝒪_w)`. Apart from the positivity of the constants, each condition comes from a fact proved elsewhere, applied to vectors of level `K′`. The one non-trivial fact the proof derives itself is that such a vector is fixed by the stabiliser at `w`, which the adjointness and the product need. Adjointness comes from the representation at `w`, which is unitary because `ρ` is; the identity `T⁺ T⁻ = q^(|n| − 2) (1 + (q^|n| − 1) P)` holds at `w` on the `J`-fixed vectors of any complex representation, unitary or not. That `P` is idempotent comes from the mean fixing the vectors of level `K`, and the commuting comes from the parts off `w` commuting with the component at `w`. Its user (`trace_eq_of_trace_cutLevel_eq`) passes a trace comparison from level `K′` up to level `K`: it turns traces at level `K` into traces of `A P` at level `K′`, and uses the line relation to reduce equal traces of `A P` to equal traces of `A^(l+1) (T⁺)^(m+1)`, which its hypothesis gives.

## Not opened
- The proofs of the lemmas above, including the local computation of `T⁺ T⁻` and of the adjoint.
- The definitions of the operators `T⁺`, `T⁻` as sums over cosets, the mean over `GL_n(𝒪_w)`, the part off `w`, the level spaces and the level algebra, beyond the words above.
