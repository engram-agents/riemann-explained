## What this proof uses
- Standing assumptions: data `D`, with the length `x` of the prime sum and the weight `b` at the `b`-places; the `m`-fold twists `ϑ`, the modulus of each with norm `N(ϑ)`; `ι_ϑ` the composite of the `m` lifts from `Y₀` to `Y_m` for `ϑ`.
- The grid-level forms: the forms of level `J(𝔟)` on the space at the outer end of the half `true` of the last path, each `φ` with its algebraic form `A(φ)`.
- Transport to `Y₀` (5.5.391): there are nonzero `c(ϑ)`, of absolute value the product of the turn ratios up to a norm power, a map `res` from the grid-level forms onto the forms of principal level on `Y₀`, and `s ≠ 0`, with the next two properties. {lean New.Data.exists_lowerChain_integral_and_weylNormSq_le}
- Its integrality: if `A(φ)` has `p`-integral values at a prime `p` not dividing `N(ϑ)`, then `(c(ϑ)/c(1)) ι_ϑ(s res φ)` has `p`-integral values. {lean New.Data.exists_lowerChain_integral_and_weylNormSq_le}
- Its size: for an automorphism `σ` of `ℂ`, if the `σ`-conjugates of the values of `A(φ)` have squared norm at most `B`, those of the trivial-twist chain of lifts of `s res φ` have squared norm at most `exp(2 x^201 b²) B`. {lean New.Data.exists_lowerChain_integral_and_weylNormSq_le}
- Short forms span (5.5.392): the grid-level forms are spanned by the `φ` whose `A(φ)` is short: its values are integral at every prime, and all their conjugates have squared norm at most `exp(x^99 b²)`. {lean New.Data.span_isShort_eq_top_gridLevelForms}
- Comparing magnitudes: `2 x^201 b² + x^99 b² ≤ x^202 b²`, from the logarithmic bounds the data carry. {lean New.Data.le_of_hasLogBound}

## Proof
1. Take `c`, `res` and `s`; the constants `c` are the ones the statement gives. As `res` is onto and the short `φ` span the grid-level forms, it suffices that each `res φ`, for `φ` short, lies in the span of the forms with both properties. {lean lines 781-785}
2. As `s ≠ 0`, it is enough that `s res φ` has both. Integrality: `A(φ)` is integral at every prime, so `(c(ϑ)/c(1)) ι_ϑ(s res φ)` is integral at every prime not dividing `N(ϑ)`. {lean lines 786-788}
3. Size: with `B = exp(x^99 b²)`, the squared norms are at most `exp(2 x^201 b²) exp(x^99 b²) = exp(2 x^201 b² + x^99 b²) ≤ exp(x^202 b²)`. {lean lines 789-792}

## About this proof
This says that, for nonzero constants `c(ϑ)` of absolute value the product of the turn ratios up to a norm power, the forms of principal level on `Y₀` are spanned by forms whose lifts, scaled by `c(ϑ)/c(1)`, are integral away from the modulus of the twist and, at the trivial twist, of squared norm at most `exp(x^202 b²)`. The forms are built at the outer end of the last path, where short forms span (5.5.392), and carried to `Y₀` by the map `res` of 5.5.391, which keeps integrality and multiplies the size by at most `exp(2 x^201 b²)`; the comparison of magnitudes absorbs both factors. Its user (5.1.19) normalises the constants at the trivial twist and passes to the good part.

## Not opened
- The proofs of 5.5.391 and 5.5.392, where the restriction map, the constants and the short forms are built.
- The definitions of the last path, the grid level and the algebraic form of a grid-level form, beyond the words above.
