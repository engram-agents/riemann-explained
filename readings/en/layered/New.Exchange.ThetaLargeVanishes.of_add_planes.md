## What this proof uses
- Standing assumptions: `E` a CM field with Weil data; `𝔠` a split tame character of weight `μ`, and `k` a natural number with `k ≤ μ` at every infinite place; hermitian spaces `W`, `V`, `W′`, `V′` over `E` with index sets `n`, `r`, `n′`, `r′`; `σ`, which orders an index set `b` and that of `V` as that of `W`, and `σ′` likewise for `V′`, `W′`; `H` a hyperbolic plane. {lean New.Exchange.ThetaLargeVanishes.of_add_planes}
- Vanishing (5.3.177): the theta integral of `(W, V)` for `σ` vanishes when it is zero throughout the unitary group of `W`, on all Schwartz vectors and standard data: `χ⁻¹(det (y; z))` if `(y; z) ∈ GL(𝒪)`, else `0`, with `χ` the semilocal character of `𝔠`, `𝒪` the integers at its ramified places, `y` an integral `b × n` matrix there and rows of `(y; z)` ordered by `σ`. {lean New.Exchange.ThetaLargeVanishes} {lean New.stdRowDatum}
- Signs: `H` has one sign `+1` and one `−1`, and `negCount` is the number of signs `−1`. Adding `H` adds one negative sign (5.3.179). {lean New.hyperbolicSigns} {lean New.Exchange.negCount} {lean New.Exchange.negCount_sumElim_hyperbolicSigns_unit}
- Adapted splittings: a splitting of `W′` over `W` with frames indexed by `p` writes `W′` as `W` plus `|p|` hyperbolic planes; it is adapted when its frames, taken together as one matrix, are orthonormal at the infinite places and integral at the finite places. The sum `H^p ⊕ W` comes with such a splitting, whose frames are columns of the identity. {lean New.Exchange.IsBaseAdapted} {lean New.Exchange.hyperbolicSum} {lean New.Exchange.removePlanes}
- Existence (5.3.164): if signs `ε` have the rank and the number of negative signs of `W` plus `|p|` planes, there is a space with signs `ε` and an adapted splitting of it over `W` with frames indexed by `p`. {lean New.Exchange.exists_isBaseAdapted}
- Same signs (5.3.178): if the theta integral of `(W, V)` vanishes, so does that of `(W₁, V₁)` whenever `W₁` has the signs of `W` and `V₁` those of `V`. {lean New.Exchange.ThetaLargeVanishes.congr_spaces}
- One plane (5.3.180): for adapted splittings `W′ = W ⊕ H` and `V′ = V ⊕ H`, with `W` of even rank and `−k ≤ rk V − rk W / 2`, if the theta integral of `(W′, V′)` vanishes for some `σ′`, so does that of `(W, V)` for `σ`. {lean New.Exchange.ThetaLargeVanishes.of_add_plane}

## Proof
1. Induct on `j ≥ 1`, for all `W`, `V` at once. {lean lines 160-160}
2. For `j = 1`: through `σ` and `σ′`, `|b| + |r| = |n|` and `|b| + |r′| = |n′|`. {lean lines 161-163}
3. Existence (5.3.164) gives `W₁` with the signs of `W′` and an adapted splitting `W₁ = W ⊕ H`; as step 2 and `|n′| = |n| + 2` give `|r′| = |r| + 2`, it gives `V₁` with the signs of `V′` and an adapted splitting `V₁ = V ⊕ H`. {lean lines 164-167}
4. The vanishing passes to `(W₁, V₁)` (5.3.178), and one plane (5.3.180) gives it for `(W, V)`. {lean lines 168-168}
5. For `j + 1`: let `τ` be a bijection ordering `b`, the two indices of a plane and `r` as the index set of `H ⊕ W`. {lean lines 169-172}
6. `H ⊕ W` and `H ⊕ V` have ranks `|n| + 2` and `|r| + 2` and one more negative sign each (5.3.179). {lean lines 173-179}
7. So `W′` has the rank and the number of negative signs of `(H ⊕ W) ⊕ H^j`, and `V′` the number of negative signs of `(H ⊕ V) ⊕ H^j`; `H ⊕ W` has even rank, and `rk(H ⊕ V) − rk(H ⊕ W) / 2 = rk V − rk W / 2 + 1 ≥ −k`. The case `j` gives the vanishing for `(H ⊕ W, H ⊕ V)` and `τ`. {lean lines 180-182}
8. The sums `H ⊕ W` and `H ⊕ V` have their adapted splittings over `W` and `V`, so one plane (5.3.180) gives the vanishing for `(W, V)` and `σ`. {lean lines 183-183}

## About this proof
The analysis is all in the one-plane descent (5.3.180), where the vanishing of a theta integral is carried to the space one plane smaller through Tate's integral. This lemma only counts. Its hypotheses are on ranks and signs, not on `W′` being `W ⊕ H^j` itself, so for one plane it first builds spaces with the right signs and adapted splittings, then moves the vanishing onto them, which is allowed because vanishing depends only on the signs (5.3.178). For more planes it removes them one at a time: the case `j` reaches `(H ⊕ W, H ⊕ V)`, and the plane next to `W` comes off last, by its own splitting. The rank condition only gains `1` on the way up, so it holds at every level. The rank of `V′` is not assumed: it follows from those of `W′` and `W` through `σ` and `σ′`. Its user is 5.3.196, which removes `2k + 1` planes to reach `(J, 0)`.

## Not opened
- The proofs of one plane, existence and same signs.
- The definitions of the theta integral, the Schwartz vectors, the splittings and adaptedness, beyond the words above.
