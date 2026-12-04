## What this proof uses
- Standing assumptions: parameters `P` and data `D` for them; the chain of `m = D.m` theta lifts runs through hermitian spaces `X_0, …, X_m` over the CM field `E = D.E`, with `Y_m` a subspace of `X_m`. `f` is the number of infinite places of `E`, `x` and `b` are the scales, `a = x b`, and `K = ℚ(√−d)`. {lean New.Data.weylNormSq_compositeLift_le}
- Source forms: the algebraic forms on `X_0` of the fixed weight that are fixed by the level of stage 0. {lean New.Data.SourceForm}
- Gram squared norm: for a complex coordinate vector `ξ`, `‖ξ‖²` is the real part of `ξ* G ξ`, with `G` the integer Gram matrix, a positive definite hermitian form. {lean New.weylNormSq}
- Chain data for the trivial twist: `Ψ` gives coefficients to tuples of finite adelic translations; its translations vanish at the places prime to the level `M` and are admissible, its values are integral, its size is bounded, and its glued tensor is jointly invariant. The trivial twist is the trivial character, with no tame places. {lean New.Data.IsChainDatum} {lean New.Data.TameChar.one} {lean New.Data.Translations}
- Admissible translations, for the trivial twist: they are integral at every place after multiplication by the conjugate of `π_M`, the integer of `E` whose prime divisors are the chosen places. {lean New.Data.admissibleTranslations}
- The composite lift of `φ` by `Ψ`: the chain of double lifts of `φ` with the glued tensor of `Ψ` as data, restricted from `X_m` to `Y_m`. {lean New.Data.compositeLift}
- Weak chain data and the restricted chain: a weak chain datum `Ψ′` gives coefficients to translates of the integral vacuum whose sum is jointly invariant, with no gluing and a larger size bound. The restricted chain of `φ` by `Ψ′` is the combination, by `Ψ′`, of the chains of `m` single lifts with those translates as data, restricted to `Y_m`. {lean New.Data.IsWeakChainDatum} {lean New.Data.restrictedChain}
- The exponent: `h_main` is the main amount (a difference of archimedean sizes and prime sums), `rem` the total remainder (the prime sums at the `a`-places, the infinite places `≡ 1` modulo `q₀`, minus their expected mean), and `gain_p` the divisibility asked of the chain at the prime `p`. {lean New.Data.mainAmount} {lean New.Data.totalRemainder} {lean New.Data.gain}
- The small non-split primes: the primes `p < x₁` that do not split in `K`. {lean New.Data.smallNonsplitPrimes}
- Expanding the gluing (3.4.209): every chain datum `Ψ` has a weak chain datum `Ψ′` with the same lifts: for every source form `φ`, the composite lift of `φ` by `Ψ` equals the restricted chain of `φ` by `Ψ′`. {lean New.Data.IsChainDatum.exists_isWeakChainDatum_compositeLift_eq}
- Size of the restricted chain (3.5.100): for a weak chain datum `Ψ′` of the trivial twist, if the `σ`-conjugate values of `φ` have squared norm at most `e^B`, those of its restricted chain by `Ψ′` have squared norm at most `exp(B + h_main − m · rem + 2 Σ_p gain_p log p + f a log³ b)`, the sum over the small non-split primes. {lean New.Data.weylNormSq_restrictedChain_le}

## Proof
1. Expanding the gluing gives a weak chain datum `Ψ′` whose restricted chain of every source form equals its composite lift by `Ψ`. {lean lines 443-445}
2. So the composite lift of `φ` by `Ψ` is the restricted chain of `φ` by `Ψ′`. {lean lines 446-446}
3. The size of the restricted chain, applied to `Ψ′` and the bound `e^B` on `φ`, gives the claimed bound at every point. {lean lines 447-447}

## About this proof
The theorem bounds the values of a composite lift: if the conjugates of the values of `φ` are at most `e^B` in squared norm, those of its lift through the chain of `m` theta lifts, glued by a chain datum, are at most `e^B` times `exp(h_main − m · rem + 2 Σ_p gain_p log p + f a log³ b)`. The proof does no estimate of its own. It expands the glued tensor of the chain datum into a combination of chains of single lifts, which gives the same lift, and then applies the bound already proved for such combinations. The work is in that bound (3.5.100), which adds up the archimedean sizes and the prime sums along the chain, and in the expansion (3.4.209).

## Not opened
- The proof of the size bound for the restricted chain (3.5.100).
- The proof that expanding the gluing gives a weak chain datum with the same lifts (3.4.209).
- The definitions of the archimedean sizes and prime sums inside `h_main`, `rem` and `gain_p`.
