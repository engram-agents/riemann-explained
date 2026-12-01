## What this proof uses
- Standing assumptions: admissible data `D` with `m` lifts; `m`-fold twists `ϑ` (1.3.255), each with a modulus `Q`, and `N(ϑ)` the product of the norms of the places of `Q`; the paths from `(m, 0)` to `(0, m)` through the two grids, each made of two halves that meet at a diagonal node. {lean New.Data.exists_transfersPeriods_of_turn} {lean New.Data.MFoldTwist}
- The conclusion (5.5.300, 5.4.60): for `i, j < m` there are numbers `c ϑ ≠ 0` with `‖c ϑ‖² = C N(ϑ)^q turnRatio i j ϑ²` for every `ϑ`, a real `C` and an integer `q` independent of `ϑ`, such that along every turn at `(i, j)` from `Γ′` to `Γ`, `Γ′` transfers periods to `Γ` with bound `vectorCountBound` and numbers `c`. {lean New.Data.HasAbsUpToNormPower} {lean New.Data.turnRatio}
- Transfers of periods (5.5.259): `Γ′` transfers periods to `Γ` with bound `k` and numbers `c` if path data `Ψ′` on `Γ′` with bound `w(ϑ)` give path data `Ψ` on `Γ` with bound `k(ϑ) w(ϑ)` such that `Ψ ∝ Ξ` implies `Ψ′ ∝ Ξ / c`. {lean New.Data.TransfersPeriods}
- Larger bounds (5.5.261): a transfer of periods with bound `k` is also one with every bound `k′ ≥ k`. {lean New.Data.TransfersPeriods.mono}
- The vector bound (5.5.118): `vectorCountBound ϑ` is the order of the residue ring of the grid modulus of `ϑ`, raised to the power `2 n_m`. {lean New.Data.vectorCountBound}
- A turn (5.5.19): a turn at `(i, j)` from `Γ′` to `Γ`: `Γ′` reaches the node `(i, j)` from the right and leaves it upwards, and `Γ` arises from `Γ′` by replacing `(i, j)` by `(i + 1, j + 1)`. {lean New.TwoGridPath.Turn}
- Turns off the diagonal (5.5.28, 5.5.29): if `i < j`, the turn changes only the half after the diagonal node, which runs along a path `q` to `(i, j + 1)`, a step down, a step right, then a path `r`; `Γ` has those two steps exchanged. If `j < i`, the same holds for the half before it, with the indices exchanged. {lean New.TwoGridPath.Turn.exists_corner_of_lt} {lean New.TwoGridPath.Turn.exists_half_true_eq_of_gt}
- Turns on the diagonal (5.5.30): if `i = j`, both halves of `Γ′` reach `(j, j + 1)` along paths `q` and end with a step down to `(j, j)`; in `Γ` that last step is a step right to `(j + 1, j + 1)`. {lean New.TwoGridPath.Turn.exists_eq_down_and_eq_right}
- Off the diagonal (5.5.268): for `u < v < m` and a half, there are `c ϑ ≠ 0` of absolute value `turnRatio u v ϑ` (`turnRatio v u ϑ` for the half before the diagonal node) up to a constant and a power of `N(ϑ)`, such that exchanging the two steps at `(u, v)` in that half transfers periods with bound `1` and numbers `c`. {lean New.Data.exists_transfersPeriods_off_diagonal}
- On the diagonal (5.5.299): for `j < m` there are `c ϑ ≠ 0` of absolute value `turnRatio j j ϑ` up to a constant and a power of `N(ϑ)` such that, for all paths `q` to `(j, j + 1)`, one in each grid, the path through `(j, j)` transfers periods to the path through `(j + 1, j + 1)` with bound `vectorCountBound` and numbers `c`. {lean New.Data.exists_transfersPeriods_diagonal}

## Proof
1. `vectorCountBound ≥ 1`, as a power of the order of a finite ring. Split according to `i < j`, `i = j` or `j < i`. {lean lines 630-631}
2. If `i < j`, take the numbers of the turn off the diagonal at `(i, j)` in the half after the diagonal node (5.5.268). A turn at `(i, j)` has that shape (5.5.28), so it transfers periods with bound `1`, hence with bound `vectorCountBound` (5.5.261). {lean lines 632-635}
3. If `i = j`, take the numbers of the turn on the diagonal (5.5.299); a turn at `(j, j)` has its shape (5.5.30). {lean lines 636-639}
4. If `j < i`, argue as in step 2 with the half before the diagonal node, at `(j, i)`, where 5.5.268 gives the ratio `turnRatio i j` again (5.5.29). {lean lines 640-643}

## About this proof
This is one step of the passage from the first path to the last (5.5.301): a turn at `(i, j)` moves one corner of a path to `(i + 1, j + 1)`. The proof sorts turns into three kinds. If `i < j` the turn changes only the half after the diagonal node, if `j < i` only the half before it, and if `i = j` it moves the diagonal node itself. The two off-diagonal kinds are one lemma (5.5.268), applied to either half, with bound `1`, which is then enlarged to `vectorCountBound`; the diagonal kind (5.5.299) has bound `vectorCountBound`. In each case the numbers `c` have absolute value `turnRatio i j` up to a constant and a power of `N(ϑ)`. Its user is the step from the first path to the last (5.5.301).

## Not opened
- The proofs of the turns off and on the diagonal (5.5.268, 5.5.299), of the shapes of turns (5.5.28, 5.5.29, 5.5.30) and of larger bounds (5.5.261).
- The definitions of the grids, the paths and their halves, the path data, proportionality, the turn ratios and the grid modulus, beyond the words above.
