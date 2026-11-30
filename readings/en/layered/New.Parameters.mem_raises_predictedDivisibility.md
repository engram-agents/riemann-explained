## What this proof uses
- Standing assumptions: parameters `P`, a tower exponent `s`; standard spaces of ranks `n` and `n'` over `E_s` and a level; characters `a`, `b` of `[U(1)]` with weights and tame parts; a lift weight `κ`; a prime `p` with an embedding of `ℂ` in `ℂ_p`, not split in `K`; `c` with `|ιₚ(c)| ≤ 1`; standard data `Φ` of level one on the space of homomorphisms.
- Divisibility at non-split primes: for standard data `f` of level one and `p`-integral `c`, the jet of the Taylor series of the theta function of `f` at `c · jetScale · z`, along a product of minors of `z_τ y_τ` for integral `y`, has valuation at least the predicted divisibility less `f₀ N³ (1 + log_p max(B, 1))`. {lean New.Parameters.norm_jet_minorProd_jetSeries_le}
- From jets to the kernel: if every such jet, times a diagonal weight, has norm at most `B₀`, then the theta kernel's translate of a standard datum multiplies the `p`-adic gauge by at most `max B₀ 0`. {lean New.Parameters.omega_mem_raises_of_jet_minorProd_le}
- The diagonal weight is `1` at the identity. {lean New.diagonalWeight_one}

## Proof
1. The translate of `Φ` by the identity is `Φ` itself. {lean lines 348-351}
2. Apply the jets-to-kernel lemma at the identity (`x = d = y = 1`). {lean lines 352-353}
3. The diagonal weight is `1`, and the jets along products of minors have the predicted divisibility, less the logarithmic error, by divisibility at non-split primes. {lean lines 354-354}

## About this proof
This is where the count of jets becomes the divisibility of one theta lift. The theta kernel of the lift from rank `n` to rank `n'` acts on forms through jets of the theta series of a standard datum along products of minors. So a lower bound for those jets, the count, bounds how far one lift raises `p`-adic valuations. At an inert prime the bound is the predicted divisibility `v(π_p) Σ_{e∈I_p} Σ_τ ((a_τ/p^e − a_τ' − a'_τ')₊ + (l_τ/p^e − l_τ')₊ − a'_τ/p^e)`, with `τ' = −p^e τ`, `a_τ` the columns of height one, `a'_τ` the other columns and `l_τ` their boxes (at `p = d` the doc-string subtracts a further half-sum for `e = 0`). For each `e` this is, term by term, the gain `v(π_p) Σ_τ (a_τ + l_τ)/p^e` less `v(π_p)` times the deduction term of changing the directions, because `x − min(x, y) = (x − y)₊`; the development states the summed form itself (the deduction is the gain less the predicted divisibility). So the positive parts of the predicted divisibility are the deductions written the other way round, and they have the shape `(y/p^e − w(τ′))₊` of the prime sum.

## Not opened
- The divisibility at non-split primes for the theta series of a standard datum.
- How the theta kernel acts through jets along products of minors.
