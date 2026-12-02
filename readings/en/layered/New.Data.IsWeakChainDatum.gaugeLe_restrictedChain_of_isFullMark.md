## What this proof uses
- Standing assumptions: data `D`; a prime `p` with the embedding `ιₚ : ℂ → ℂ_p`; a twist `ϑ` with a weak chain datum `Ψ`, and `p` prime to `N(ϑ)`, the norm of the twist's modulus; an integral source form `v`; a set `Λ` of primes of `E` above `p`; `m` lifts, `f` infinite places of `E`, `a = x b` the long order and `x₁` the second cut-off. {lean New.Data.IsWeakChainDatum.gaugeLe_restrictedChain_of_isFullMark}
- Gauges: a form has gauge at most `c` if its value at every point `g` has `p`-adic gauge at most `c` there. A bound `p^(−r)` is a valuation at least `r`. {lean New.GaugeLe}
- Integral source forms: source forms, forms on `X_0` of the level of stage `0`, with gauge at most `1`. {lean New.Data.integralSourceForms}
- Gain and loss: `gain p = m (Σ_τ s_p(a, τ) + k F(p))`, the sum over the a-places `τ`, is the divisibility asked of the chain; `loss p = f a (log b)²/p`, times `m` if `p ≡ ±1` modulo `m`. {lean New.Data.gain} {lean New.Data.loss}
- Marks: `Λ` is marked if it is disjoint from its conjugate, each of its primes is induced by an a-place, and `p < x₁` is exceptional with `χ_K(p) ≠ 1`; a full mark also contains, for each a-place, its induced prime or that prime's conjugate. `S` is the set of infinite places that induce a prime of `Λ`. {lean New.Data.IsFullMark} {lean New.Data.IsMarked} {lean New.Data.IsExceptional} {lean New.Data.placesInducing}
- The scaled Hecke operator: `Y`, an operator and not the space `Y_m`, is the product over `l ∈ Λ` of `p^(A_l) T_l`, where `T_l` is the Hecke operator at `l` of index `𝔯`, the least integer with `m ≤ p^𝔯`, and `A_l` is `a` times the number of a-places inducing `l`. {lean New.Data.IsMarked.scaledHeckeOperator} {lean New.Data.ceilLogLifts}
- Chains: `restrictedChain ϑ Ψ` is the `Ψ`-combination of the chains of `m` theta lifts, restricted from `X_m` to `Y_m`. {lean New.Data.restrictedChain}
- Low columns and the divisibility bound: the low columns at `σ` for lift `j` are the columns of height below `n_{j+1}` other than `1` in the diagram of `σ`, with `n_i` the rank of `X_i`; `divisibilityBound p j S` is the predicted divisibility of lift `j` with the columns of height one at `S` removed, plus `γ_p` per removed box, less a logarithmic term. {lean New.Data.lowColumns} {lean New.Data.divisibilityBound}
- The transfer and the lift loss: `ν_p = 𝔯 f (n_m + 𝔯)`; the lift loss of lift `j` is `𝔯` times the number of low columns at the places of `S`, less `divisibilityBound p j S`. {lean New.Data.transferExponent} {lean New.Data.liftLoss}
- Positivity (1.3.113): a number with a lower bound `exp l` is positive; so `m > 0`. {lean New.Data.HasLogBound.pos}
- Exceptional primes are inert (3.4.38): `χ_K(p) = −1`. {lean New.Data.IsExceptional.chiK_eq_neg_one}
- The valuation of `π_p`: it is `1/2` if `p = d`, where `K = ℚ(√−d)`, and `1` otherwise; and `χ_K(p) ≠ 0` gives `p ≠ d`. {lean New.piPrimeValuation} {lean New.piPrimeValuation_of_ne} {lean New.ne_of_chiK_ne_zero}
- Only collisions lose (3.4.29): for `j < m`, `p < x₁` non-split and a set `S` of infinite places, `gain p / m − collisionSum p S − f a (log b)²/(p m)`, plus `a/x₁` times the valuation of `π_p` for each a-place in `S`, is at most `divisibilityBound p j S`. {lean New.Data.le_divisibilityBound}
- No collision is left (3.4.70): for a full mark, the sum of `a/p^e` over the collisions outside `S`, the pairs `(τ, e)` with `e` in the set `I_p` of positive partner exponents and `τ` and `(−p^e) τ` both a-places outside `S`, is `0`. {lean New.Data.IsFullMark.collisionSum_placesInducing_eq_zero} {lean New.Data.collisionSum}
- The transfer and the low columns (3.4.71): for `j < m` and `Λ` marked, `#Λ ν_p` plus `𝔯` times the number of low columns at the places of `S` is at most `loss p / m`, plus `a/x₁` for each a-place in `S`. {lean New.Data.IsMarked.card_mul_transferExponent_add_sum_lowColumns_le}
- The loss is large (3.4.10): `f a (log b)²/p ≤ loss p`. {lean New.Data.le_loss}
- Hecke operators in the chain (3.4.117): for `Λ` marked, `p` prime to `N(ϑ)` and `v` integral, the form `restrictedChain ϑ Ψ (Y^m v)` has gauge at most `p` to the sum over `j < m` of `#Λ ν_p` plus the lift loss of lift `j`. {lean New.Data.IsWeakChainDatum.gaugeLe_scaledHeckeOperator_pow}
- Weaker bounds (3.4.242): a bound `p^r` gives the bound `p^r′` for every `r′ ≥ r`. {lean New.GaugeLe.rpow_mono}

## Proof
1. `m > 0`. {lean lines 260-260}
2. For each lift `j < m`, `#Λ ν_p` plus the lift loss of lift `j` is at most `(2 loss p − gain p)/m`. {lean lines 261-278}
   1. As `p` is exceptional, `χ_K(p) = −1`, so `p ≠ d` and `π_p` has valuation `1`; a full mark leaves no collision outside `S`. As `p < x₁` is non-split, only collisions lose gives `gain p / m − f a (log b)²/(p m)`, plus `a/x₁` per a-place in `S`, at most `divisibilityBound p j S`.
   2. By 3.4.71, `#Λ ν_p` plus `𝔯` times the number of low columns at the places of `S` is at most `loss p / m`, plus `a/x₁` for each a-place in `S`.
   3. By 3.4.10 and step 1, `f a (log b)²/(p m) ≤ loss p / m`.
   4. Adding steps 2.1 and 2.2, the `a/x₁` terms cancel, and with step 2.3 the cost of lift `j` is at most `loss p / m − gain p / m + loss p / m`.
3. A full mark is marked, so by 3.4.117 the form has gauge at most `p` to the sum over `j < m` of these costs; by 3.4.242 it is enough that the sum is at most `2 loss p − gain p`. {lean lines 279-279}
4. By step 2 the sum is at most `m` times `(2 loss p − gain p)/m`, which is `2 loss p − gain p` as `m > 0`. {lean lines 280-283}

## About this proof
This is the valuation of the chains of lifts at an exceptional prime, on forms first multiplied by Hecke operators. For any non-split prime below `x₁`, 3.4.248 gives the chain of an integral form valuation at least `gain p − loss p − m · collisionSum p ∅`, and in the divisibility at one prime (3.4.256), at such a prime that is not exceptional, one more loss pays for the collisions. At an exceptional prime the form is first multiplied by `Y^m`, the `m`-th power of the scaled Hecke operators at a full mark `Λ`. Then 3.4.117 bounds the chain lift by lift: each lift costs `#Λ ν_p`, plus its lift loss, the cost of its low columns at the places `S` inducing `Λ` less its divisibility bound with the columns of height one at `S` removed. This proof is the bookkeeping of those costs. For a full mark no collision is left outside `S`. The `a/x₁` that only collisions lose credits to each a-place of `S` cancels the `a/x₁` that 3.4.71 allows for the low columns and the transfer, and the logarithmic term takes a second `loss p / m`. So each lift costs at most `(2 loss p − gain p)/m`, and the chain has valuation at least `gain p − 2 loss p`. Its user is 3.4.255, the valuation of the composite lift at an exceptional prime, which feeds the exceptional case of the divisibility at one prime (3.4.256).

## Not opened
- The proofs of 3.4.29, 3.4.70, 3.4.71 and 3.4.117.
- The definitions of twists and weak chain data, the theta lifts, the Hecke operators, the diagrams and their predicted divisibility, `γ_p`, the local prime sums `s_p`, `F(p)` and the number `k` in the gain, the a-places, `χ_K` and exceptional primes, beyond the words above.
