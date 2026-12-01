## What this proof uses
- Standing assumptions: a CM field `E`, a finite index set `n` and the group `G_f` of finite adelic points of the unitary group; a split place `w`; a level `K`; an index `i`; two representations `ρ`, `ρ′` of `G_f` on complex inner product spaces. {lean New.trace_eq_of_trace_cutLevel_eq}
- The hypotheses: `K` contains the maximal compact subgroup at `w`; `ρ`, `ρ′` are unitary; their vectors of level `K′` (next line) form finite-dimensional spaces; `F` keeps the `K`-fixed vectors in every representation and is a combination of elements whose component at `w` is in `GL_n(𝒪_w)`. {lean New.trace_eq_of_trace_cutLevel_eq} {lean New.maxCompactAt} {lean New.universalLevelAlgebra} {lean New.localIntGL}
- The cut level: `K′` is the part of `K` whose component at `w` lies in the stabiliser in `GL_n(𝒪_w)` of the line of `e_i` modulo `w`. {lean New.cutLevel} {lean New.lineStabilizer}
- The trace hypothesis: for all `l`, `m`, the element `b = (T⁺)^(m+1) · (F^(l+1))′` acts on the vectors of level `K′` with the same trace in `ρ` and in `ρ′`; here `T⁺` is the line Hecke element at `w`, its power placed at `w` (with its inverse conjugate transpose at `w̄`), and `(F^(l+1))′` is `F^(l+1)` without its components at `w` and `w̄`. {lean New.lineHecke} {lean New.ofSplitPlace} {lean New.offPlace}
- The conclusion: operators `T`, `T′` that act as `F` on the vectors of level `K` in `ρ` and in `ρ′` have the same trace. {lean New.trace_eq_of_trace_cutLevel_eq} {lean New.levelSpace}
- Spherical vectors: vectors fixed by the maximal compact subgroup at `w` are acted on by such an `F` through its part off `w`. {lean New.asAlgebraHom_offRep_apply} {lean New.offRep}
- The trace at the cut level: if `K` contains the maximal compact subgroup at `w`, level `K′` is finite-dimensional and `F` keeps the vectors fixed by the part of `K` off `w`, its action `T` at level `K` has the trace of `A P` at level `K′`, with `A` its action off `w` and `P` the mean over `GL_n(𝒪_w)`. {lean New.trace_offAction_mul_mean}
- The line relation: in a unitary representation, at level `K′`, `A`, `T⁺`, its adjoint `T⁻` and `P` satisfy `T⁺ T⁻ = q^(n−2) (1 + (q^n − 1) P)`, `P` idempotent and `A` commuting with `T⁺`, `T⁻`, where `q` is the order of the residue field at `w`. {lean New.lineRelation_offAction} {lean New.LineRelation}
- Comparing traces: for two such systems with the same constants, if `A^(l+1) (T⁺)^(m+1)` and its counterpart have the same trace for all `l`, `m`, then so do `A P` and `A′ P′`. {lean New.LineRelation.trace_mul_mean_eq}
- Powers as group-algebra elements: at level `K′`, `A^l (T⁺)^m` is the action of `(T⁺)^m`, placed as above, times `(F^l)′`. {lean New.coe_offAction_pow_mul_raiseAt_pow_apply}

## Proof
1. Vectors of level `K` are fixed by the maximal compact subgroup at `w`, so `F` acts on them, in `ρ` and in `ρ′`, through its part off `w`. {lean lines 367-373}
2. By the trace at the cut level, `tr T = tr (A P)` and `tr T′ = tr (A′ P′)` at level `K′`. {lean lines 374-375}
3. Both systems satisfy the line relation with the same constants, so it suffices that `A^(l+1) (T⁺)^(m+1)` and its counterpart have the same trace for all `l`, `m`. {lean lines 376-378}
4. These operators are the actions of `b`, so the trace hypothesis gives the equality. {lean lines 379-380}

## About this proof
This moves a trace comparison down from level `K` to the smaller level `K′` cut out by the stabiliser of a line at the split place `w`. At level `K` the vectors are spherical at `w`, so `F` acts through its part off `w`, and its trace equals that of `A P` at level `K′`, `P` the mean over `GL_n(𝒪_w)`. The raising operator `T⁺`, its adjoint and `P` satisfy a quadratic relation at level `K′`, and that relation recovers the trace of `A P` from the traces of `A^(l+1) (T⁺)^(m+1)`. These are traces of group-algebra elements, which the hypothesis compares. Its user is the trace comparison for a test function cuspidal at a split place (`trace_eq_of_isCuspidalAt`).

## Not opened
- The proofs of the five lemmas above.
- The definitions of the line Hecke element, the raising operator, the mean over `GL_n(𝒪_w)` and the level spaces, beyond the words above.
