## What this proof uses
- Standing assumptions: an admissible filling `S` of shape `𝔰` over a CM field `E` with Weil data; `b = S.b` the size parameter; `k` the rank of `X₀` and `ϱ` the number of hyperbolic planes, `n = ϱ + 1`; `f` the number of infinite places; `N` the prime of `S` and `M = p₀ p₁`.
- The fixed vectors: a set `Sg` of chosen places above `p₀`, with a nonzero vector `ξ_w` of the span of the frame given at each `w`, modulo `w` or its conjugate. {lean New.Filling.FrameVector}
- The hypotheses: finitely many labels `i`, with `(c_i, c′_i, reduction of κ_i, σ_i)` distinct; the reduction of each `κ_i` in the fixer of the `ξ_w`; `σ_i` in the floor group, with last frame product `t_i` in a finite set `T₀` of units and `|t_i|² > N²` at every infinite place. {lean New.Filling.fixer} {lean New.Shape.Form.floorGroup}
- Their places: a finite set `T` of places, stable under conjugation, off which the elements of `T₀` and their inverses, `1/M`, `1/N`, and the lattice basis with its inverse are integral; and each translate of `σ_i` by the class representatives of `c_i`, `c′_i` integral off `T`. {lean New.Filling.IsIntegralOff}
- The conclusion: for each `i`, add the coset sums over `(c_i, reduction of κ_i, c′_i)` at `w_(p, t_i) σ_i` over the `ϱ`-tuples `p` in `T₀`; the squared norms of these sums, added over `i`, are at most `(1 + b⁻⁴) b^(−6k|Sg|) 𝒟_main U²`, `U` the unipotent covolume. {lean New.Filling.unipotentCovolume}
- The heads: `w_(p, t)` is the Weyl element of the head with first entries `p`, then `t`, then `1`. {lean New.Floors.FloorGroups.weylElem}
- The coset sum (4.6.114): the sum of the amplitudes of the cut Bessel function at `u γ u′⁻¹`, over the rational unipotent `u`, `u′` for which this element lies over `(c, s, c′)`. {lean New.Filling.cosetAmplitude}
- The main second moment (4.4.59): `𝒟_main = sourceDim² / (besselDegree · mass)`, with the mass of the genus of the standard Hermitian lattice. {lean New.Filling.mainSecondMoment}
- A filling datum (4.6.138): the product of the completions at `T` is a finite place with a place datum `G` that is a filling datum for `S`. {lean New.Filling.exists_isFillingData}
- A sieve group (4.6.206): for a filling datum `G` with `1/M` integral off `T`, some group `Y` between the congruence group of `G` and the integral points contains the component at `T` of each integral element whose reduction fixes the `ξ_w`, and gives the sieve system of the next line. {lean New.Filling.IsFillingData.exists_intermediateGroup_sieveSystem}
- Its sieve system: the floor forms of `G` (positions up to `ϱ`) and the last entry density (the top), divided by the mass ratio of `Y`, with mass at most `(1 + b⁻⁶) / b^(6k|Sg|)`. {lean New.Filling.IsFillingData.exists_intermediateGroup_sieveSystem}
- Siegel's step (4.6.219): for a filling datum `G`, `k = kPred + 1`, a group `Y` as above and labels as in the hypotheses with each `κ_i` in `Y` at `T`, the square of the normalising constant `normalizingConst kPred` times the left side is at most `(1 + b⁻⁶) · scaledSiegelConst` times the real part of the top sum. {lean New.Filling.IsFillingData.mul_sum_norm_sum_cosetAmplitude_sq_le} {lean New.Filling.normalizingConst}
- The top sum: over the last entries `t′` and pairs of `ϱ`-tuples `p`, `q` in `T₀`, the product over the infinite places of the top forms `bandLimit n` of the Bessel systems with the last entry density at `T`, divided by the mass ratio of `Y`. {lean New.Filling.IsFillingData.mul_sum_norm_sum_cosetAmplitude_sq_le} {lean New.Filling.scaledSiegelConst}
- The sieve (4.6.112): for a finite set `A` of units with `t`, `1/t` integral off `T` for `t ∈ A`, `1/M` integral off `T`, a sieve system with mass at most `m` and `U′ ⊆ A`, the real part of the top sum over last entries in `U′` and pairs of tuples in `A` is at most the bound of the next line. {lean New.Filling.sieve}
- Its bound: `(∏_{i < n} poissonConst i) · ((∏_v (1 + b⁻¹⁰) / deg v) · m + b^(2403 n⁹ f) · decayConst)`. {lean New.Filling.sieve}
- The constant (4.6.215): for `k = kPred + 1` and `|Sg| ≤ f`, `(1 + b⁻⁶) · scaledSiegelConst` times the sieve's bound with `m = (1 + b⁻⁶) / b^(6k|Sg|)` is at most the square of the normalising constant times `(1 + b⁻⁴) b^(−6k|Sg|) 𝒟_main U²`. {lean New.Filling.sieve_constant_le}
- The normalising constant (4.6.216): its square is positive. {lean New.Filling.normalizingConst_sq_pos}

## Proof
1. As `1000 (2ϱ + 2) ≤ k`, write `k = kPred + 1`. {lean lines 583-583}
2. Take a filling datum `G` at `T` (4.6.138) and a sieve group `Y` for `Sg` and the `ξ_w` (4.6.206). {lean lines 587-588}
3. By Siegel's step (4.6.219), the square of the normalising constant times the left side is at most `(1 + b⁻⁶) · scaledSiegelConst` times the top sum over the last entries `t_i`; each `κ_i` lies in `Y` at `T`, as its reduction fixes the `ξ_w`. {lean lines 589-602}
4. The sieve (4.6.112), with `A = T₀`, the last entries in `T₀` and the mass bound of `Y`, bounds the top sum; at the top position `n > ϱ` the form is the last entry density. {lean lines 603-609}
5. The coefficient `(1 + b⁻⁶) · scaledSiegelConst` is nonnegative, and `|Sg| ≤ f`, as there are `f` chosen places above `p₀`. {lean lines 610-613}
6. Multiply the sieve bound by the coefficient, apply the constant (4.6.215), and divide by the square of the normalising constant, which is positive (4.6.216). {lean lines 614-615}

## About this proof
This is the energy estimate for the coset sums: the coset sums at the Weyl elements of the heads, added over the tuples of first entries, have total squared norm at most a power of `b` times the main second moment and the square of the unipotent covolume. Siegel's step turns the squared norms into a sum, over pairs of heads with a common last entry, of products of top forms at the infinite places and densities at `T`; the sieve bounds that sum by removing the entries one at a time, and the constant lemma checks that the result fits the claimed bound. The proof only joins these three: it builds the filling datum and the group the sieve needs, and divides by the normalising constant. Its user bounds the link moment of the open elements with it (4.6.221).

## Not opened
- The proofs of Siegel's step (4.6.219), the sieve (4.6.112), the sieve group (4.6.206) and the constant (4.6.215).
- The axioms of the sieve (SieveSystem, 4.6.4), stated in words in the sieve's docstring.
- The definitions of the floor group, the floor forms, the last entry density, the Poisson and decay constants and the normalising constant, beyond the words above.
