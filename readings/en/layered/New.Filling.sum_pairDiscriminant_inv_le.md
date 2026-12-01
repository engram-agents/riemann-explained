## What this proof uses
- Standing assumptions: a CM field `E` with a primitive root of unity of order 5040 and `f` infinite places; filling data `S` of shape `𝔰` over `E` with the standing hypotheses `S.IsAdmissible` and size parameter `b`; `n = 𝔰.n` and `k` the rank of `X₀`; a whole number `l ≤ n³`. {lean New.Filling.Classes} {lean New.Shape.k} {lean New.Shape.n}
- The conclusion (4.5.583): the sum of `disc(γ, γ′)^(−k)`, over all classes `c`, `c′` and all near pairs over `c`, `c′` whose common lattice has corank `l` and discriminant at most `b^(n³ f)`, is at most `τ^(l+2) n_p`, the sum taken in `[0, ∞]`. {lean New.Filling.sum_pairDiscriminant_inv_le} {lean New.Filling.pairDiscriminant}
- Bounded-discriminant pairs (4.5.581): the near pairs over `c`, `c′`, two near, chosen terms over one block `(c, s, c′)` with agreeing `s`, whose common lattice has rank `k − l`, that is corank `l`, and discriminant at most `b^(n³ f)`. {lean New.Filling.boundedDiscNearPairs}
- The scales (4.4.63, 4.4.159): `τ = b^(k f/4)`, and `n_p` is the number of labels, the elements of the reduced image of the Bessel subgroup, times the number of classes, divided by the `(k f)`-th power of the prime of the data. {lean New.Filling.tailScale} {lean New.Filling.pairCountScale} {lean New.Filling.reducedImage}
- Bounded lattices of a class (4.5.580): the lattices `L` of rank `r` in the lattice of the class `c` in `X₀`, with `disc L ≤ b^(n³ f)`. {lean New.Filling.ClassBoundedDiscLattice} {lean New.Filling.discriminant}
- Pairs to lattices (4.5.582): for a class `c`, `l ≤ n³` and `r + l = k`, the sum over all `c′` and all bounded-discriminant pairs of corank `l` over `c`, `c′` of `disc^(−k)` is at most the number of labels, times the sum of `(disc L)^(−k)` over the bounded lattices of rank `r` of `c`, times `τ`. {lean New.Filling.sum_pairDiscriminant_inv_le_tsum}
- Lattices of given corank (4.5.429): for `r + l = k`, the sum over all classes `c` and the bounded lattices of rank `r` of `c` of `(disc L)^(−k)` is at most the number of classes divided by the `(k f)`-th power of the prime, times `τ^(l+1)`. {lean New.Filling.sum_discriminant_inv_le}

## Proof
1. If `l > k`, no common lattice has corank `l`, so every set of pairs is empty and the sum is `0`. {lean lines 191-197}
2. Otherwise write `k = r + l`. {lean lines 198-198}
3. For each class `c`, pairs to lattices (4.5.582) bounds its part of the sum by the number of labels, times the lattice sum of `c`, times `τ`. {lean lines 199-204}
4. Summed over the classes, the lattice sums are at most the number of classes divided by the `(k f)`-th power of the prime, times `τ^(l+1)` (4.5.429). {lean lines 205-207}
5. The product of the number of labels, that bound and `τ` is `τ^(l+2) n_p`. {lean lines 208-212}

## About this proof
This is the count of near pairs, each weighted by its discriminant to the power `−k`. The pairs over one class are bounded by the labels times the lattices of rank `k − l`, at the cost of a factor `τ` (4.5.582), and the lattices of corank `l` are then counted over all classes at once (4.5.429), which gives `τ^(l+1)` times the number of classes over the `(k f)`-th power of the prime. The labels and that ratio make up the pair-count scale `n_p`, so each corank `l` contributes at most `τ^(l+2) n_p`. Its user is the summation step for products of two term sizes (4.5.593), which spends one more `τ` on the `n³ + 1` coranks.

## Not opened
- The proofs of pairs to lattices (4.5.582) and of lattices of given corank (4.5.429).
- The definitions of near pairs, the common lattice, the class lattices, the discriminant and the labels, beyond the words above.
