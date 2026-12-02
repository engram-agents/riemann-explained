## What this proof uses
- Standing assumptions: data `D` for parameters `P`; a prime `p` with a `p`-adic place and the embedding `ιₚ` of `ℂ` in `ℂ_p`; `m` the number of lifts, `f` the number of infinite places of the field `E` of the data, `a = x b` the long order, to which the prime sums run, with `x` the first scale and `b` the weight at the `b`-places, and `x₁` the second cut-off. {lean New.Data.IsChainDatum.gaugeLe_compositeLift_of_isFullMark}
- Gauges: the gauge of a value `ξ` at a point `g` is the largest `p`-adic absolute value of a coordinate of `g⁻¹ · ιₚ(ξ)`, `g⁻¹` acting in the weight; a form has gauge at most `c` if its value at every `g` has gauge at most `c` at `g`. A bound `p^(−r)` is a valuation at least `r`. {lean New.GaugeLe} {lean New.weylGauge}
- Integral source forms: `O_ι` is the ring of complex numbers whose image under `ιₚ` has absolute value at most `1`, and `I` is the `O_ι`-module of source forms, forms on `X_0` of the level of stage `0`, with gauge at most `1`. {lean New.embValRing} {lean New.Data.SourceForm} {lean New.Data.integralSourceForms}
- Gain, loss and `j_p`: `gain p = m (Σ_τ s_p(a, τ) + k F(p))`, the sum over the a-places `τ`; `loss p = f a (log b)²/p`, times `m` if `p ≡ ±1` modulo `m`; and `j_p = ⌈2 m f a/p⌉`. {lean New.Data.gain} {lean New.Data.loss} {lean New.Data.collisionExponent}
- Full marks: `Λ` is a set of primes of `E` above `p`, disjoint from its conjugate, each induced by an a-place, containing for each a-place its induced prime or that prime's conjugate; `p < x₁` is exceptional and `χ_K(p) ≠ 1`. {lean New.Data.IsFullMark} {lean New.Data.IsMarked} {lean New.Data.IsExceptional}
- The scaled Hecke operator: `Y`, an operator and not the space `Y_m`, is the product over `l ∈ Λ` of `p^(A_l) T_l`, where `T_l` is the Hecke operator at `l` of index `⌈log_p m⌉` and `A_l` is `a` times the number of a-places inducing `l`; it acts on source forms over `O_ι`. {lean New.Data.IsMarked.scaledHeckeOperator} {lean New.Data.heckeScalingExponent}
- Chain data: `Ψ` is a chain datum for the twist `ϑ`, and `p` is prime to `N(ϑ)`, the product of the norms of the places of `ϑ`'s finite set `Q`. A weak chain datum has no gluing, its translations need not vanish anywhere and may have denominators above `N`, and its size bound is different. {lean New.Data.IsChainDatum} {lean New.Data.IsWeakChainDatum}
- Lifts: `compositeLift ϑ Ψ φ` passes `φ` through the `m` lifts, in pairs, with the glued tensor of `Ψ` as data, and restricts from `X_m` to `Y_m`; `restrictedChain ϑ Ψ′` is the `Ψ′`-combination of chains of `m` single lifts, restricted the same way, and is linear. {lean New.Data.compositeLift} {lean New.Data.restrictedChain}
- Expanding a chain datum (3.4.209): every chain datum `Ψ` has a weak chain datum `Ψ′` with `compositeLift ϑ Ψ φ = restrictedChain ϑ Ψ′ φ` for every source form `φ`. {lean New.Data.IsChainDatum.exists_isWeakChainDatum_compositeLift_eq}
- Valuation (3.4.250): for a weak chain datum `Ψ′`, `p` prime to `N(ϑ)`, a full mark `Λ` and `u ∈ I`, the form `restrictedChain ϑ Ψ′ (Y^m u)` has gauge at most `p^(2 loss p − gain p)`. {lean New.Data.IsWeakChainDatum.gaugeLe_restrictedChain_of_isFullMark}
- The crude bound (3.4.249): for a weak chain datum `Ψ′`, `p` prime to `N(ϑ)`, `p < x₁` with `χ_K(p) ≠ 1`, and `v ∈ I`, the form `restrictedChain ϑ Ψ′ (p^(j_p) v)` has gauge at most `p^(loss p − gain p)`. {lean New.Data.IsWeakChainDatum.gaugeLe_pow_collisionExponent_smul}
- Gauge rules (3.4.242, 3.4.243): a bound `p^r` gives the bound `p^r′` for every `r′ ≥ r`; and as the gauge is ultrametric, a bound `c` on two forms is a bound `c` on their sum. {lean New.GaugeLe.rpow_mono} {lean New.GaugeLe.add}
- The loss is large (3.4.10): `f (log b)² (a/p) ≤ loss p`. {lean New.Data.le_loss}

## Proof
1. `loss p ≥ 0`: `f (log b)² (a/p)` is not negative, and it is at most `loss p`. {lean lines 387-387}
2. Expand `Ψ` into a weak chain datum `Ψ′` with the same composite lift on every source form (3.4.209). {lean lines 388-390}
3. As `φ` lies in `Y^m I + p^(j_p) I`, write `φ = Y^m u + p^(j_p) v` with `u` and `v` in `I`. {lean lines 391-395}
4. So the composite lift of `φ` is `restrictedChain ϑ Ψ′ (Y^m u) + restrictedChain ϑ Ψ′ (p^(j_p) v)`. {lean lines 396-396}
5. By 3.4.250 the first term has gauge at most `p^(2 loss p − gain p)`. By 3.4.249 the second has gauge at most `p^(loss p − gain p)`, as `p < x₁` and `χ_K(p) ≠ 1` for a full mark, which is at most the first bound as `loss p ≥ 0`, and the ultrametric gauge bounds the sum. {lean lines 397-398}

## About this proof
This is the valuation of the composite lift at an exceptional prime, on a module cut down by Hecke operators. At a non-split `p < x₁` that is not exceptional, the loss pays for all collisions between a-places; at an exceptional one that payment is not used, and the valuation is proved not on all of `I` but on `Y^m I + p^(j_p) I`, where `Y` is the product of the scaled Hecke operators at the primes of a full mark. The proof trades the chain datum for a weak one with the same composite lift (3.4.209), so that both pieces are restricted chains. On `Y^m I`, 3.4.250 gives valuation at least `gain p − 2 loss p`; on `p^(j_p) I`, 3.4.249 gives `gain p − loss p`, more than needed. The gauge is ultrametric, so the sum keeps the weaker bound. That the module has small index in `I` is a separate lemma; both feed the divisibility at one prime (3.4.256), in its exceptional case.

## Not opened
- The proofs of 3.4.209, 3.4.249 and 3.4.250.
- The index of `Y^m I + p^(j_p) I` in `I`.
- The definitions of twists, chain data and their gluing, the theta lifts, the Hecke operators, the local prime sums `s_p`, `F(p)` and the number `k` in the gain, the a-places, `χ_K` and exceptional primes, beyond the words above.
