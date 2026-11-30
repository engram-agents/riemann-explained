## What this proof uses
- Standing assumptions: an admissible filling `S` over a CM field `E` with Weil data; `b = S.b` the size parameter; `k` the rank of `X₀`; a set `Sg` of chosen places above the first level prime `p₀`, with a nonzero vector of the span of the frame given at each, modulo the place or its conjugate; `Ω` the open elements of the fixer of these vectors; `N` the prime of `S`.
- Open: `s` is open if at some chosen place above `p₀` its proper leading minors of frame products are all nonzero. {lean New.Filling.IsOpenElement}
- The link moment: the sum, over classes `c`, `c′`, reductions `s ∈ Ω` and submodules `Λ`, of the squared norm of the block over `(c, s, c′)` of the terms with link `Λ`, for the cut Bessel function; here the terms are those with nonzero discriminant. {lean New.Filling.linkSecondMoment} {lean New.Filling.termDisc}
- The bound: `(1 + b⁻⁴) b^(−6k|Sg|) 𝒟_main U²`, with `𝒟_main` the main second moment and `U` the unipotent covolume. {lean New.Filling.mainSecondMoment} {lean New.Filling.unipotentCovolume}
- The entries: `𝒯` is the finite set of quotients of two bounded nonzero integers of `E`. {lean New.Filling.entrySet}
- Places (4.6.122): for a finite set of nonzero elements of `E` there is a finite set `T` of places, stable under conjugation, off which they are units and the inverse of the modulus, the lattice basis with its inverse, and `1/N` are integral. {lean New.Filling.exists_places_integralOff}
- Open elements (4.6.209): if `s` is open, every term over a block `(c, s, c′)` has all its proper leading minors of frame products nonzero. {lean New.Filling.IsOpenElement.leadingMinor_ne_zero}
- Naming a link: `σ` fixes the `ϱ` hyperbolic pairs, the last diagonal entry `t` of its frame products lies in `𝒯` with `t t̄ − N²` totally positive, `Λ` is the link of `w_1 σ`, its translate is integral off `T`, and `κ` is a lift of `s`; `w_p` is the Weyl element of a tuple `p`. {lean New.Filling.NamesLink}
- Blocks as coset sums (4.6.155): if the entries are units off `T`, the terms over `(c, s, c′)` have nonzero leading minors, and the block `A` of the terms with link `Λ` is nonzero, then some `t`, `σ`, `κ` name the link, and `A` is the sum, over the `ϱ`-tuples `p` in `𝒯`, of the coset sums at `w_(p, t) σ`. {lean New.Filling.exists_amplitudeSum_eq_sum_cosetAmplitude}
- The energy of coset sums (4.6.220), its hypotheses: finitely many distinct labels `(c_i, c′_i, reduction of κ_i, σ_i)` with reductions in the fixer, `σ_i` in the floor group with last frame product `t_i` in a finite set of units off `T` (here `𝒯`), `|t_i|² > N²` at every infinite place, translates integral off `T`, and `T` as in the places line. {lean New.Filling.sum_norm_sum_cosetAmplitude_sq_le}
- Its conclusion: for each `i` add the coset sums at `w_(p, t_i) σ_i` over the `ϱ`-tuples `p`; the squared norms of these sums, added over `i`, are at most the bound. {lean New.Filling.sum_norm_sum_cosetAmplitude_sq_le}

## Proof
1. Take places `T` for the entries `𝒯`. The link moment is a sum of nonnegative terms, so it is enough to bound each finite family `F` of nonzero blocks. {lean lines 637-643}
2. A block of `F` is `(c, c′, s, Λ)` with `s` open in the fixer, so its terms have nonzero leading minors; its class sum (the block of the terms with link `Λ`) is a sum of coset sums; choose for each block `t`, `σ`, `κ` naming its link. {lean lines 644-661}
3. Distinct blocks get distinct labels `(c, c′, reduction of κ, σ)`: the reduction of `κ` is `s`, and `σ` determines the link. {lean lines 662-670}
4. With the naming properties of step 2, the injectivity of step 3 and the places of step 1 as its hypotheses, the energy of coset sums bounds the sum over `F` of the squared class sums; as `F` was any finite family, so is the link moment. {lean lines 671-682}

## About this proof
This is the energy estimate: over the open elements of a fixer at `|Sg|` places, the link moments of the terms with nonzero discriminant add up to at most `(1 + b⁻⁴) b^(−6k|Sg|) 𝒟_main U²`. The proof is bookkeeping. Each block whose reduction is open rewrites, by the passage from global to local terms (4.6.155), as a sum of coset sums, and is labelled by its two classes, its reduction and an element `σ` that names its link. Distinct blocks get distinct labels, so the energy of coset sums (4.6.220), where the depth lies, bounds them all at once. Its user is the bound over the open elements of a fixer (4.4.626), which feeds this estimate to the square expansion.

## Not opened
- The proofs of the energy of coset sums (4.6.220), of the passage to coset sums (4.6.155) and of the choice of places (4.6.122).
- The definitions of the blocks, the links, the cut Bessel function, the coset sums, the floor group and the frame products, beyond the words above.
