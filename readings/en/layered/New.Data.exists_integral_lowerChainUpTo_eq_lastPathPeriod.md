## What this proof uses
- Standing assumptions: admissible data `D` with `m` lifts; `m`-fold twists `ϑ`, each with a modulus `Q` of norm `Nm Q`; the spaces `Y₀, …, Y_m` of the lifts, and the grid of spaces `Ỹ^i_j` whose forms of level `𝔟` at `Ỹ^m_0` start every path. {lean New.Data.gridLevelForms}
- The conclusion, part 1 (5.4.60, 5.5.248): numbers `c ϑ ≠ 0` with `‖c ϑ‖² = C (Nm Q)^q f(ϑ)²` for a real `C` and an integer `q` independent of `ϑ`, where `f` is the product over `i, j < m` of `turnRatio i j`. {lean New.Data.HasAbsUpToNormPower} {lean New.Data.turnRatio}
- The conclusion, part 2 (5.5.122, 5.5.365): path data `Ψ ϑ` on the last path, with values sums of at most `lastPathBound ϑ` roots of unity. {lean New.Data.IsPathDatum} {lean New.Data.lastPathBound}
- The conclusion, part 3 (3.2.535, 5.5.355): a number `η` and a map `res` from the forms of level `𝔟` onto the forms of principal level on `Y₀` such that, for every `ϑ`, conjugate form `y′` on `Y_m` and form `φ`, the level index times `∫ y′ · lowerChainUpTo ϑ m (res φ)` is `η · Ξ / c ϑ`, `Ξ = lastPathPeriod (Ψ ϑ)` at `(y′, φ)`. {lean New.Data.lowerChainUpTo} {lean New.Data.lastPathPeriod}
- The level index (3.2.491): the index of `levelY ϑ m`, the elements of the lattice stabiliser of `Y_m` reducing to `1` at the chosen places and at the places of `Q`. {lean New.Data.levelY}
- A turn's ratio (5.5.248): `turnRatio i j ϑ` is the product over `1 ≤ s ≤ t` of the ratios of Hecke values at `s` of the product of the untwisted characters of the lifts `i + 1` and `j + 1`, at the twist `ϑ^(j+1)`. {lean New.Data.turnRatio}
- Path data (5.5.122): a function of the matrices on a set of edges, fixed by admissible families twisted by the edge characters, zero unless the vertical edges carry matrices with left inverses, with values sums of at most a given number of roots of unity. {lean New.Data.IsPathDatum}
- The last path's sum (5.5.355): `Ξ` is the sum, over the tuples `S` of matrices on the last path, of `Ψ S` times the integral over the finite points of `Y^m_m`, modulo the rational points, of the pairing of the two chains of lifts of `y′` and `φ`. {lean New.Data.lastPathPeriod}
- The period on a path (5.5.148, 5.5.147): `gridPeriod Γ Ψ g` at a triple `(ϑ, y′, φ)`: the sum over the tuples `S` on `Γ` of `Ψ_ϑ(S)` times the pairing at the real point `g` of the images of `y′` and `φ` along the two halves of `Γ`. {lean New.Data.gridPeriod} {lean New.Data.PeriodTriple}
- The first path (5.5.316): path data `Ψ₀ ϑ` on the first path (at most `edgeMatrixCountBound ϑ^(2m)` roots of unity per value), a real point `g`, a number `α` and a map `res` onto, with `∫ y′ · lowerChainUpTo ϑ m (res φ) = α · gridPeriod (first) Ψ₀ g (ϑ, y′, φ)`. {lean New.Data.exists_isPathDatum_first}
- From the first path to the last (5.5.301, 5.5.259): numbers `c ϑ ≠ 0` as in part 1 such that path data `Ψ′` on the first path give path data `Ψ` on the last, the bound multiplied by `vectorCountBound^(m²)`, and `Ψ ∝ Ξ′` implies `Ψ′ ∝ Ξ′ / c`. {lean New.Data.exists_transfersPeriods_first_last} {lean New.Data.TransfersPeriods}
- Proportional (5.5.149): `Ψ ∝ Ξ′` on a path when at each real point the period of `Ψ` is `Ξ′` times a number that depends neither on the twist nor on the forms. {lean New.Data.IsProportional}
- The last path is proportional (5.5.364, 5.5.85): `Ψ ∝ lastPathPeriod (Ψ ϑ) / triangleGLCard ϑ m` on the last path, `triangleGLCard ϑ m` the order of the general linear group of the rank of `Y_m` modulo `ϖ Q`, `ϖ` the integer of norm `M`. {lean New.Data.isProportional_lastPathPeriod} {lean New.Data.triangleGLCard}
- The level index as an order (3.2.174): the order of the general linear group modulo `ϖ Q`, the modulus of the level places (the chosen places and those of `Q`), is the index of the level that reduces to `1` there. {lean New.LevelPlaces.card_GL_levelModulus}

## Proof
1. Take the first path's data: `Ψ₀`, `g`, `α` and `res` onto, with the pairing equal to `α` times the period of `Ψ₀` on the first path at `g`. {lean lines 412-412}
2. Carry them through the `m²` turns: numbers `c ϑ` with the absolute value of part 1, and path data `Ψ` on the last path, such that a proportionality of `Ψ` gives one of `Ψ₀` divided by `c`. {lean lines 413-414}
3. On the last path `Ψ` is proportional to `Ξ / triangleGLCard ϑ m`, so `Ψ₀` is proportional to that divided by `c`: the first path's period at `g` is `η` times `Ξ / triangleGLCard ϑ m / c ϑ` for one `η`. {lean lines 415-418}
4. Write the product over `i, j < m` as one over pairs, take the constant `α · η`, and replace `triangleGLCard ϑ m` by the level index, which it equals; dividing through gives the claim. {lean lines 419-424}

## About this proof
This turns the pairing of a form on `Y_m` with the chain of lifts of a form on `Y₀` into a finite sum on the last path of the grid, up to constants. The first path writes the pairing as a period of path data; each of the `m²` turns moves the data one step towards the last path, at the cost of a factor whose size is a ratio of Hecke values, collected in `c`; and on the last path the period is a fixed multiple of the finite sum `Ξ` over the level index. Its user pairs this with the dual pairing to recover the values of the chain (5.5.390).

## Not opened
- The proofs of the first path (5.5.316), of the transfer through the turns (5.5.301) and of the last path's proportionality (5.5.364).
- The definitions of the grid of spaces, the paths and their turns, the edge characters and the chains of lifts, beyond the words above.
