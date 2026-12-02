## What this proof uses
- Standing assumptions: admissible data `D`; `d_T` the dimension of the good forms, `f` the number of infinite places, `a = x b`, `m` the number of lifts and `k = r + 1 − m`; `ι` runs over the pairs of a prime `l` and an isomorphism `ℂ ≃ ℚ̄_l`.
- The direction amount: `A = Σ_σ (s_∞(κ(σ)) − s_fin(κ(σ), σ))` over all infinite places `σ`, the size of a derivative of order `κ(σ)` less the prime sum that measures its divisibility. {lean New.Data.directionAmount}
- The budget: `β = f a log³ b / (m k)`, the bound for the sum over all primes of the logarithmic denominator bounds; its numerator `f a log³ b` is the unit of loss. {lean New.Data.denominatorBudget} {lean New.Data.errorUnit}
- Small ratios: a family `θ` of `m`-fold twists, one for each `ι`, has small ratios if the modulus of `θ ι` is prime to `l` and, for `1 ≤ j ≤ m`, every ramified pair and each sign `s = ±1`, the inverse ratios of `L`-values at `(θ ι)^j` (for `s = 1`) or at its inverse (for `s = −1`) form a family of height at most `x₁`. {lean New.Data.HasSmallRatios}
- Twists with few congruences: the data have a regular family (next line) of `m`-fold twists. {lean New.exists_isRegularFamily}
- Through twists with few congruences, regular families: a family is regular if it has small ratios and, for each `j`, its `j`-th powers have denominators within the budget `β`. {lean New.Data.IsRegularFamily}
- The cost of one lift: for a regular family `θ` and each lift `1 ≤ j ≤ m`, the family `Z_j(1) / Z_j(θ ι)` of ratios of Gram determinants has height at most `d_T k (log b · β − A)`. {lean New.Data.heightLe_liftDeterminant_ratio}

## Proof
1. Take a regular family `θ` of `m`-fold twists; it has small ratios. {lean lines 144-145}
2. `k` is not `0`, from the recorded logarithmic bounds of the data. {lean lines 146-146}
3. From `β = f a log³ b / (m k)`: `k (log b · β) = f a log⁴ b / m`. {lean lines 147-149}
4. So `d_T (f a log⁴ b / m − k A) = d_T k (log b · β − A)`, and the cost of one lift gives, for each `1 ≤ j ≤ m`, that `Z_j(1) / Z_j(θ ι)` has height at most this number. {lean lines 150-151}

## About this proof
Single lifts at good twists says that there is a family of `m`-fold twists `θ ι`, one for each prime `l` and isomorphism `ℂ ≃ ℚ̄_l`, with small ratios, such that for every lift `1 ≤ j ≤ m` the ratios `Z_j(1) / Z_j(θ ι)` of Gram determinants have height at most `d_T (f a log⁴ b / m − k A)`. Order: ∃ θ, then ∀ j. The proof joins two results: twists with few congruences give a regular family, and the cost of one lift bounds the ratio for each lift of a regular family. What this proof adds is the budget in the form the inverse ratio needs: `k (log b · β)` is exactly `f a log⁴ b / m`, by the definition of `β`. The bound it states is the one the inverse ratio adds up over the `m` lifts.

## Not opened
- The proofs of twists with few congruences and of the cost of one lift (both have readings of their own).
- How the inverse ratio uses this bound for the `m` lifts.
