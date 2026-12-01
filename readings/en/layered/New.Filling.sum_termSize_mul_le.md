## What this proof uses
- Standing assumptions: a CM field `E` with a primitive root of unity of order 5040; filling data `S` of shape `𝔰` over `E` with the standing hypotheses `S.IsAdmissible`; for all classes `c`, `c′`, a set `P(c, c′)` of pairs `(γ, γ′)` of rational points; a real `B ≥ 0`. {lean New.Filling.G} {lean New.Filling.Classes}
- The hypotheses: every pair in `P(c, c′)` is a near pair over `c`, `c′`; and each such pair `(γ, γ′)`, whose common lattice has discriminant `disc(γ, γ′)` and corank `l`, that is `k` minus the dimension of `commonLink(γ, γ′)`, has a real `η > 0` and a real `D` as on the next line. {lean New.Filling.IsNearPairOverAgreeingBlock} {lean New.commonLink}
- Its budget: `(disc(γ, γ′) η)² ≤ G(γ) G(γ′)`, with `G` the level gauge of a term at its cell rank; `D` is at least the second moments of both cell ranks; and `τ^(l+6) D η^(−k) ≤ B`, with `τ` the tail scale and `k` the rank of `X₀`. {lean New.Filling.pairDiscriminant} {lean New.Filling.tailScale} {lean New.Shape.k}
- The conclusion (4.5.593): the sum, over all classes `c`, `c′` and all pairs `(γ, γ′)` in `P(c, c′)`, of `size(γ) · size(γ′)` is at most `τ B`, with `size = S.termSize c c′` and the sum taken in `[0, ∞]`, a negative product counting as `0`. {lean New.Filling.sum_termSize_mul_le} {lean New.Filling.termSize}
- Near pairs (4.5.286): two near representatives over one block `(c, s, c′)` whose reduction `s` agrees. {lean New.Filling.IsNearPairOverAgreeingBlock}
- The common lattice (4.5.279, 4.5.280, 4.4.152): `L₁₂` is the part of `L_γ ∩ L_γ′` in `commonLink(γ, γ′)`, the vectors of `X₀` that are the first entry of a pair orthogonal to `z` lying in both links; `disc(γ, γ′)` is its discriminant. {lean New.Filling.pairLattice} {lean New.Filling.pairDiscriminant} {lean New.commonLink}
- The scales (4.4.63, 4.4.159): `τ = b^(k f/4)`, with `b` the size parameter and `f` the number of infinite places, and `n_p` the pair-count scale. {lean New.Filling.tailScale} {lean New.Filling.pairCountScale}
- Positivity (4.4.196, 4.4.199): `τ ≥ 1` and `n_p > 0`. {lean New.Filling.one_le_tailScale} {lean New.Filling.pairCountScale_pos}
- Corank and discriminant (4.5.587): the common lattice of a near pair has corank at most `n³` and discriminant at most `b^(n³ f)`, with `n = 𝔰.n`. {lean New.Filling.IsNearPairOverAgreeingBlock.corank_le_and_pairDiscriminant_le} {lean New.Shape.n}
- Bounded-discriminant pairs (4.5.581, 4.5.588): the near pairs over `c`, `c′` whose common lattice has corank `l` and discriminant at most `b^(n³ f)`; a near pair lies in this set for `l` its own corank. {lean New.Filling.boundedDiscNearPairs} {lean New.Filling.IsNearPairOverAgreeingBlock.mem_boundedDiscNearPairs}
- One pair (4.5.591): for a near pair with `η`, `D` and `B` as in the budget, `size(γ) size(γ′) ≤ B disc(γ, γ′)^(−k) / (τ^(l+2) n_p)`. {lean New.Filling.IsNearPairOverAgreeingBlock.ofReal_termSize_mul_le}
- The count (4.5.583): for `l ≤ n³`, the sum of `disc^(−k)` over all classes `c`, `c′` and all bounded-discriminant pairs of corank `l` is at most `τ^(l+2) n_p`. {lean New.Filling.sum_pairDiscriminant_inv_le}
- Few coranks (4.5.592): `n³ + 1 ≤ τ`. {lean New.Filling.cube_add_one_le_tailScale}

## Proof
1. `τ > 0` and `n_p > 0` (4.4.196, 4.4.199). {lean lines 261-263}
2. For a corank `l`, give a pair `(γ, γ′)` the weight `w_l(γ, γ′) = B disc(γ, γ′)^(−k) / (τ^(l+2) n_p)`. {lean lines 264-266}
3. Each pair in `P(c, c′)` costs at most the sum, over `l ≤ n³`, of `w_l` on the bounded-discriminant pairs of corank `l`. {lean lines 267-280}
   1. Its corank `l` is at most `n³` (4.5.587), and by One pair (4.5.591) its product of sizes is at most `w_l(γ, γ′)`. {lean lines 270-275}
   2. The pair lies in the bounded-discriminant set of corank `l` (4.5.588), so `w_l(γ, γ′)` is one term of that sum. {lean lines 276-280}
4. For each `l ≤ n³`, the sum of `w_l` over all `c`, `c′` and all bounded-discriminant pairs of corank `l` is at most `B`: the factor `B / (τ^(l+2) n_p)` comes out, and the count (4.5.583) bounds the rest by `τ^(l+2) n_p`. {lean lines 281-288}
5. Extend each pair sum from `P(c, c′)` to all pairs (the inclusion is injective) and exchange the sums over `l` and over `c`, `c′`; the total is at most `(n³ + 1) B ≤ τ B` (4.5.592). {lean lines 289-306}

## About this proof
This is the summation step for products of two term sizes: a budget `B` for each near pair becomes the bound `τ B` for the whole sum. Each pair costs at most `B disc^(−k) / (τ^(l+2) n_p)` at its corank `l`, and the count says that the pairs of one corank have `Σ disc^(−k) ≤ τ^(l+2) n_p`, so each corank contributes at most `B`. There are at most `n³ + 1` coranks, which one more factor `τ` absorbs. The exponent `l + 6` in the budget is the `l + 2` of the count plus the `4` that the sizes bring: One pair rests on 4.5.590, `size(γ) size(γ′) ≤ τ⁴ D η^(−k) disc^(−k) / n_p`. Its users bound the pairs of terms in one link class (4.5.598) and in different link classes (4.5.597).

## Not opened
- The proofs of One pair (4.5.591), of the product of two sizes it rests on (4.5.590), of the bound on corank and discriminant (4.5.587) and of the count (4.5.583).
- The definitions of near representatives, the level gauge, the second moments, the term size and the pair-count scale, beyond the words above.
