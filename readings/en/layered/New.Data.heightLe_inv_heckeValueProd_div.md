## What this proof uses
- Standing assumptions: admissible data `D` with `m` lifts, `k = r + 1 − m`, the second cut-off `x₁`, the denominator budget and the direction amount; a lift index `j`, `1 ≤ j ≤ m`. {lean New.Data.denominatorBudget} {lean New.Data.directionAmount}
- The hypothesis (5.1.17, 5.1.16): `θ` is a regular family of `m`-fold twists, one `θ ι` for each prime `ℓ` and `ι : ℂ ≅ ℚ̄_ℓ`: the modulus of `θ ι` is prime to `ℓ`, the ratios are small, and the denominators stay within the budget. {lean New.Data.IsRegularFamily} {lean New.Data.HasSmallRatios}
- The conclusion: the family over `ι` of the inverses of the quotients `(heckeValueProd j ((θ ι)^j) / heckeValueProd j 1)` has height at most `10 m x₁ + k (6 · denominatorBudget − directionAmount)`. {lean New.HeightLe}
- The Hecke value product (6.2.240, 6.2.239): `heckeValueProd j ϑ` is the product, over the three pairs `(ν_i, z_i)` of the exchanges at `j`, of the Hecke values for the chosen places and the places of `ϑ`, at `(ν_i ϑ^(s_i))⁻¹`, with `s_i = 1` for the pair of the `j`-th lift and `±1` for the two pairs with tame parts `ω^(±j)`. {lean New.Data.heckeValueProd} {lean New.Data.exchangePair}
- Height (1.2.17): `y` has height at most `c` if some `H ≠ 0`, `α` and `h ℓ ≥ 0` have `|σ H| ≤ exp α` for every automorphism `σ` of `ℂ`, `|ι(H y_ι)|_ℓ ≤ ℓ^(h ℓ)` for every `ι`, and `α + Σ h ℓ log ℓ ≤ c` over every finite set of primes. {lean New.HeightLe}
- Splitting the product (6.4.159): there are `e`, a set `A` with `2 #A = k`, a set `B` with `#B = 5m`, main pairs `p a` for `j`, ramified pairs `q b` and signs `s b`, none depending on `ϑ`, such that `heckeValueProd j ϑ` is the product described on the next line. {lean New.Data.exists_heckeValueProd_eq_mul_prod_ratio}
- Its product: for every twist `ϑ`, `heckeValueProd j ϑ = N(ϑ)^e · (∏_{a ∈ A} (p a).ratio ϑ · ∏_{b ∈ B} (q b).ratio ϑ (s b))² · heckeValueProd j 1`, with `N(ϑ)` the product of the norms of the places of `ϑ`. {lean New.Data.exists_heckeValueProd_eq_mul_prod_ratio}
- The ratio (5.1.5): `(ν, z).ratio ϑ s = |L(z, (ν ϑ^s)⁻¹)| / |L(z, ν⁻¹)|`, both without the Euler factors at the chosen places and their conjugates, the numerator also without those at the places of `ϑ` and their conjugates. {lean New.Data.CriticalPair.ratio}
- Main pairs (6.4.155): for a regular family and a main pair `p` for `j`, the family of `1 / p.ratio ((θ ι)^j)` has height at most `6 · denominatorBudget − directionAmount`. {lean New.Data.heightLe_inv_ratio}
- Ramified pairs (5.1.16): for a ramified pair `q` and a sign `s`, the family of the inverses of `q.ratio ((θ ι)^j) s` has height at most `x₁`. {lean New.Data.HasSmallRatios}
- Heights of products and powers (1.2.25, 1.2.24, 1.2.26): heights add over finite products and under products of two families, and multiply by `n` under `n`-th powers. {lean New.HeightLe.prod} {lean New.HeightLe.mul} {lean New.HeightLe.pow}
- Up to a power of the modulus (6.4.85): for a regular family, if `y` has height at most `c ≤ c′` and each `y′ ι` is `0` or `y ι` times an integer power of `N(θ ι)`, then `y′` has height at most `c′`. {lean New.Data.IsRegularFamily.heightLe_of_eq_zpow_mul}

## Proof
1. Split the product (6.4.159): `e`, `A`, `B`, the main pairs `p a`, the ramified pairs `q b` and the signs `s b`. {lean lines 1071-1073}
2. The inverse main ratios at `(θ ι)^j` have height at most `6 · denominatorBudget − directionAmount` each (6.4.155), so their product over `A` has height at most `#A` times that. {lean lines 1074-1076}
3. The inverse ramified ratios have height at most `x₁` each, as the ratios are small, so their product over `B` has height at most `#B · x₁`. {lean lines 1077-1079}
4. The product of the two, squared, has height at most `2 (#A (6 · denominatorBudget − directionAmount) + #B · x₁)`, which is the claimed bound as `2 #A = k` and `#B = 5m`. {lean lines 1080-1083}
5. Where the family of the claim is nonzero, `heckeValueProd j 1 ≠ 0`, and by step 1 at `(θ ι)^j` it is the family of step 4 times `N(θ ι)^(−e)`, since `(θ ι)^j` and `θ ι` have the same places; so the bound passes to it (6.4.85). {lean lines 1080-1087}

## About this proof
This bounds the height of the inverse ratio of the product of Hecke values of the three exchanges, at the `j`-th power of a regular family of twists against the untwisted product, over all primes at once. The product splits, up to a power of the norm of the twist, into the square of `k/2` ratios of `L`-values at main pairs and `5m` at ramified pairs. A main pair costs `6 · denominatorBudget − directionAmount` by the bound for one main pair (6.4.155), and a ramified pair costs `x₁` because the family has small ratios. The norm of the twist is prime to every `ℓ` and does not change the height. Its user bounds the height of the ratio of lift determinants (6.1.63).

## Not opened
- The proofs of the split (6.4.159), of the bound for one main pair (6.4.155) and of the passage through powers of the modulus (6.4.85).
- The definitions of the exchanges, the Hecke values `lValueProd`, the denominator budget and the direction amount, beyond the words above.
