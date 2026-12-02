## What this proof uses
- Standing assumptions: a Frobenius cycle `T` with `N ≥ 1` letters from a local ring `W` to a field `K` of characteristic `p`, with `P` a power of `p` and `q = P^N` elements in the residue field of `W`; forms in `k` variables in each letter, of degree `n` in each letter, on which `GL_k(W)` acts by linear substitution. {lean New.FrobeniusCycle} {lean New.FrobeniusCycle.P}
- The hypotheses (3.6.395): naturals `1 ≤ r < k`, `m ≥ 2(k + 1)` and `n > 0`, and a real `θ ≤ 1`, with `8 N k m P^(2r) ≤ θ n`.
- The conclusion (3.6.395): the index in `GL_k(W)` of the parahoric subgroup with blocks `r`, `k − r` times `dim S` is at most `(1 + θ) μ^N`, where `μ` is the number of monomials of degree `n` in `k` variables and `S` is the defect conditions with ideal `0` above `3m` along `(r − 1, r)`. {lean New.parahoric} {lean New.twoBlock} {lean New.Monomials}
- Defect conditions (3.6.17): the forms whose translates by the block diagonal matrices with blocks `r`, `k − r` have coefficient in an ideal `I` at every exponent whose defect along `(r − 1, r)` at some letter exceeds the bound. {lean New.FrobeniusCycle.defectConditions}
- Cone and slab (3.6.364, 3.6.344): the cone `C₀` of real vectors of defect at most `0` along every simple root at every letter (Pieri's inequalities); the slab `Σ(D)` of vectors with nonnegative entries whose degree in each letter `s` lies in `[D(s) − 1, D(s)]`. {lean New.FrobeniusCycle.defectCone} {lean New.degreeSlab}
- Dimension by volume (3.6.388): for `1 ≤ r < k` and `m ≥ 2(k + 1)`, some degrees `D(s) ∈ [1, n + 4 m P^(2r)]` have `dim S` at most the number of flags of the Levi subgroup with blocks `r`, `k − r` (its index over its intersection with the lower Iwahori subgroup, of matrices lower triangular modulo the maximal ideal) times the volume of `C₀ ∩ Σ(D)`. {lean New.FrobeniusCycle.exists_finrank_defectConditions_le_volume}
- Counting flags (3.6.392): for every block size `r`, the parahoric index times the number of flags of the Levi subgroup is at most `F = ∏_{l<k} (q^(l+1) − 1)/(q − 1)`. {lean New.FrobeniusCycle.index_mul_relIndex_le}
- The share of the cone (3.6.394): for all degrees `D`, `F` times the volume of `C₀ ∩ Σ(D)` is the volume of `Σ(D)`. {lean New.FrobeniusCycle.prod_mul_volume_defectCone_inter_degreeSlab}
- The volume of the slab (3.6.390): for `k ≥ 1`, if `D(s) ≤ B` for every letter `s`, the volume of `Σ(D)` is at most `|B^(k−1)/(k−1)!|^N`. {lean New.volume_degreeSlab_le}
- Monomials (3.6.391): for `k ≥ 1`, `μ ≥ n^(k−1)/(k−1)!`. {lean New.pow_div_factorial_le_card_monomials}
- Two real facts: `1 + u ≤ exp(u)` for every real `u`, and `exp(u) ≤ 1 + 2u` for `0 ≤ u ≤ 1`.

## Proof
1. Dimension by volume gives degrees `D(s) ∈ [1, n + 4 m P^(2r)]` with `dim S` at most the number of flags of the Levi subgroup times the volume of `C₀ ∩ Σ(D)`. {lean lines 944-946}
2. Let `E = 4 m P^(2r)`; the hypothesis reads `2 N k E ≤ θ n`, and `D(s) ≤ (1 + E/n) n ≤ exp(E/n) n` by the first real fact. {lean lines 947-954}
3. `k ≥ 1`, as `r < k`. {lean lines 955-956}
4. Let `ξ = N (k − 1) E / n`; then `2ξ ≤ 2 N k E / n ≤ θ ≤ 1`, so the second real fact gives `exp(ξ) ≤ 1 + 2ξ ≤ 1 + θ`. {lean lines 957-966}
5. The bound is a chain of four inequalities. {lean lines 967-968}
   1. By step 1, the index times `dim S` is at most the index times the number of Levi flags times the volume of `C₀ ∩ Σ(D)`. {lean lines 969-971}
   2. Counting flags bounds the index times the Levi flags by `F`, and the share of the cone turns `F` times that volume into the volume of `Σ(D)`. {lean lines 972-973}
   3. The volume of the slab with `B = exp(E/n) n` (steps 2 and 3) bounds this by `(exp(E/n) n)^((k−1)N) / (k−1)!^N = exp(ξ) (n^(k−1)/(k−1)!)^N`. {lean lines 974-979}
   4. Step 4 and the count of monomials bound this by `(1 + θ) μ^N`. {lean lines 980-983}

## About this proof
The bound is a cancellation. Dimension by volume bounds `dim S` by the number of flags of the Levi subgroup times the volume of the cone `C₀` in the slab. The parahoric index times those flags is at most the number `F` of all flags, and the cone fills exactly the share `1/F` of the slab. So the index times `dim S` is at most the volume of the slab, which is at most `μ^N`, the number of exponents of degree `n` in each letter, times a factor `exp(ξ)`. A small case shows the cancellation: for `k = 2` and `r = 1`, `F = q + 1`, the number of lines in the plane over the residue field; the parahoric is by definition the preimage of a Borel subgroup modulo the maximal ideal, of index `q + 1`, and the Levi subgroup is diagonal, with one flag. The factor `exp(ξ)` is lost because the slab's degrees may exceed `n` by `E`. Large degree makes `ξ ≤ θ/2`, so `exp(ξ) ≤ 1 + θ`. Its user is the edge condition (3.6.436), which takes `S` as the residue space at one edge.

## Not opened
- The proofs of dimension by volume (3.6.388), counting flags (3.6.392), the share of the cone (3.6.394), the volume of the slab (3.6.390) and the count of monomials (3.6.391).
- The definitions of the Frobenius cycle, the defect weights and the parahoric and Levi subgroups, beyond the words above.
