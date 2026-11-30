## What this proof uses
- Standing assumptions: parameters `P`, a tower exponent `s`; standard spaces of ranks `n`, `n'` and a level; characters `a`, `b` with weights; a lift weight `κ`; a prime `p` with an embedding of `ℂ` in `ℂ_p`; standard data `Ψ` of level `δ`; points `x`, `y` integral above `p` and `d` diagonal with entries `u`; a bound `B` on weighted jets of standard data of level `δ`.
- The kernel through Schur jets: for points `x`, `y` integral above `p` and `d` acting as `diag(u τ)` at each place `τ`, if every entry of the jet matrix of every standard `f`, times the diagonal weight (which depends on `u`), has norm at most `B`, then the translate of a standard datum by `(1, x d y)` multiplies `p`-adic gauges by at most `max B 0`. {lean New.Parameters.omega_mem_raises_of_schurJet_le}
- Minors dominate Schur entries: when `κ` has no column of height strictly between the two ranks, an entry of the Schur jet matrix of `F` has norm at most the jet of `F` along some product of minors `P_y`, with `y` integral. {lean New.exists_norm_schurJet_le_norm_jet_minorProd}
- Schur jets commute with mapping coefficients to `ℂ_p`. {lean New.map_schurJet}
- The diagonal weight is non-negative. {lean New.diagonalWeight_nonneg}

## Proof
1. Reduce to bounding each entry of the Schur jet matrix of the theta series `F` of a standard `f`. {lean lines 278-281}
2. Each entry is bounded by the jet of `F` along a product of minors with integral `y`. {lean lines 282-284}
3. Map to `ℂ_p`, multiply by the non-negative diagonal weight, and apply the assumed bound on jets along products of minors. {lean lines 285-286}

## About this proof
This is the hinge between the theta lift and the count. A theta kernel of weight `κ` from rank `n` to rank `n'` acts on a standard datum through the matrix of jets of its theta series (not opened here; the first Uses line gives only its hypothesis): the entry at `(i', i)` is `P(∂)F(0)` for the polynomial `P` at `(i', i)` of the Schur matrix `schur κ z`. Under the weight condition (no column of height strictly between `n` and `n'`), each entry is bounded by a jet along a product of minors `P_y` with integral `y`, the polynomials the count handles. So a lower bound for valuations of jets along products of minors, for all integral `y`, is a bound on how far one lift raises `p`-adic valuations. The translate is by `(1, x d y)` with `x`, `y` integral above `p`; a later reading takes `x = d = y = 1`.

## Not opened
- How the theta kernel acts through the Schur jet matrix.
- Why an entry of the Schur matrix is dominated by a product of minors.
