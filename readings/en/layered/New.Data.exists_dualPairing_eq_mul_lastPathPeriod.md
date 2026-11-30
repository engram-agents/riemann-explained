## What this proof uses
- Standing assumptions: admissible data `D` with `m` lifts; `m`-fold twists `ϑ`, with `N(ϑ)` the product of the norms of the places of the modulus of `ϑ`; the spaces `Y₀, …, Y_m` of the lifts; the grid-level forms `φ`, the forms of level `𝔟` at `Ỹ^m_0`; the finite points `g` of `Y_m`; and the vectors `v` of the dual weight on `Y_m`. {lean New.Data.DualVector}
- The conclusion, part 1 (5.4.60, 5.5.248): numbers `c ϑ ≠ 0` such that `‖c ϑ‖²` is `f(ϑ)²` times a real constant and a fixed integer power of `N(ϑ)`, the constant and the exponent independent of `ϑ`, where `f` is the product over `i, j < m` of `turnRatio i j`. {lean New.Data.HasAbsUpToNormPower} {lean New.Data.turnRatio}
- The conclusion, part 2 (5.5.122, 5.5.365): path data `Ψ ϑ` on the last path, with values sums of at most `lastPathBound ϑ` roots of unity. {lean New.Data.IsPathDatum} {lean New.Data.lastPathBound}
- The conclusion, part 3 (5.5.355): a number `η′` and a linear map `res` from the grid-level forms onto the forms of principal level on `Y₀` such that for every `ϑ`, `φ`, `g` and `v`, the pairing of `v` with the value at `g` of `(c ϑ / c 1) · lowerChain ϑ (res φ)` is `η′ Ξ`, `Ξ = lastPathPeriod (Ψ ϑ)` at `(δ_g(v), φ)`. {lean New.Data.lastPathPeriod}
- The chain's values (3.2.536, 3.2.535): `lowerChain ϑ y` is the chain of lifts `lowerChainUpTo ϑ m y` of a form `y` of principal level on `Y₀`, read through `toAlgForm` as algebraic forms of the weight on `Y_m`. {lean New.Data.lowerChain} {lean New.Data.lowerChainUpTo}
- The pairing (5.5.377): the integer matrix of the invariant pairing of the dual weight on `Y_m` with the weight on `Y_m`; "the pairing of `v` with a value" is taken through it. {lean New.Data.dualPairing}
- The delta form (5.5.383, 5.5.384): `δ_g(v)` is the algebraic form of the dual weight on `Y_m`, of level `levelY ϑ m`, supported on the class of `g` with value `v` there, read as a conjugate form on `Y_m`. {lean New.Data.lastPathConjDelta} {lean New.Data.lastPathDelta}
- The chain pairing as a period (5.5.375): `c`, `Ψ` as in parts 1 and 2, a number `η` and a linear map `res` onto, with the index of the level `levelY ϑ m` times `∫ y′ · lowerChainUpTo ϑ m (res φ)` (over the adelic group of `Y_m` modulo its rational points) equal to `η · lastPathPeriod (Ψ ϑ) / c ϑ` at `(y′, φ)`, for every conjugate form `y′` on `Y_m`. {lean New.Data.exists_integral_lowerChainUpTo_eq_lastPathPeriod}
- Pairing with a delta form (5.5.387): for every form `y` of principal level on `Y₀`, the level index times `∫ δ_g(v) · lowerChainUpTo ϑ m y`, over the same domain, is the pairing of `v` with the value at `g` of `lowerChain ϑ y`, divided by the dimension `d_Y` of the weight on `Y_m`. {lean New.Data.integral_lastPathConjDelta_mul}

## Proof
1. Take `c`, `Ψ`, `η` and `res` from the chain pairing as a period, and set `η′ = d_Y · η / c 1`. {lean lines 646-649}
2. For `ϑ`, `φ`, `g` and `v`, pairing with a delta form at `y = res φ` and the chain pairing at `y′ = δ_g(v)` have the same left side, so the pairing of `v` with the value at `g` of `lowerChain ϑ (res φ)`, divided by `d_Y`, is `η · Ξ / c ϑ`. {lean lines 650-654}
3. Multiply by `d_Y · c ϑ / c 1`; the pairing is linear in the value, so the left side is the pairing with `(c ϑ / c 1) · lowerChain ϑ (res φ)` at `g` and the right side is `η′ Ξ`. {lean lines 655-655}

## About this proof
This reads the values of a chain of lifts through sums on the last path. A vector `v` of the dual weight at a finite point `g` gives the delta form `δ_g(v)`; integrating it against the chain of lifts picks out the pairing of `v` with the chain's value at `g`, up to the dimension of the weight, and by the chain pairing as a period (5.5.375) the same integral is a multiple of the last path's sum at `(δ_g(v), φ)`. The constants are rescaled so that they carry the twist only through `c ϑ / c 1`, with one number `η′` for all twists, points, vectors and forms. Its user tests the chain's values against dual vectors to bound their denominators and sizes (5.5.391).

## Not opened
- The proofs of the chain pairing as a period (5.5.375) and of pairing with a delta form (5.5.387).
- The definitions of the grid-level forms, the chain of lifts, the dual weight and its pairing, the delta forms and the last path's sum, beyond the words above.
