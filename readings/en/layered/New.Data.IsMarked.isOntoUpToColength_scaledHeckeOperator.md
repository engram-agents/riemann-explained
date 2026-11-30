## What this proof uses
- Standing assumptions: data `D`; a prime `p` with an embedding of `ℂ` in `ℂ_p`; a marked set `Λ` of primes above `p`, a prime `l ∈ Λ`, and a natural number `j₀`.
- An exceptional prime is inert in `K`, has the exceptional-orbit properties (`o₀` odd, `o₀ ≤ r`, `m` divides the order of the place named by `−p`), and, being non-split, is at least `13`. {lean New.Data.IsExceptional.chiK_eq_neg_one} {lean New.Data.IsExceptional.hasExceptionalOrbits} {lean New.Parameters.thirteen_le_of_chiK_ne_one}
- The orbit: for an a-place `τ`, an injective family `t i`, indexed modulo `N`, of a-places, with `t (i+1)` the place named by `−p^{o₀}` times `t i`, runs through exactly the a-places inducing `l` or its conjugate. {lean New.Data.exists_orbit_of_mem_aPlaces}
- The orbit is a Frobenius cycle: the embeddings of the valuation ring of `l` along the orbit are each congruent modulo `p` to the `p^{o₀}`-th power of the one before, even exactly where `t i` induces `l`, so parities alternate. {lean New.Data.IsMarked.exists_frobeniusCycle}
- Half of the letters are even. {lean New.FrobeniusCycle.card_isEven_add_self}
- `p` is not a unit of the `p`-integral numbers. {lean New.Data.not_isUnit_natCast_embValRing}
- The size conditions hold for this cycle with `θ = 1/(m² f)`. {lean New.Data.isLargeDegree_of_le_card}
- The edge bound for a Frobenius cycle: the scaled Hecke operator keeps the integral source forms and is onto modulo `p^{j₀}` up to an index of exponent at most `(3c + θ j₀) · dim`, with `c` the divisor constant of the cycle. {lean New.Columns.isOntoUpToColength_scaledHeckeOperator_of_frobeniusCycle}
- The divisor constant is small: `3c ≤ 12 a ℓ/(m p)` for a cycle of `N = 2ℓ` letters. {lean New.Data.three_mul_divisorConstant_le}

## Proof
1. As `p` is exceptional, it is inert, `o₀` is odd, and `p < x₁` is non-split; take an a-place `τ` inducing `l`, and let `N` be the order of the place named by `−p^{o₀}`. {lean lines 351-362}
2. The a-places inducing `l` or its conjugate form one orbit `t` of length `N` under that place. {lean lines 363-369}
3. Along the orbit the embeddings of the valuation ring of `l` form a Frobenius cycle for `p` with exponent `o₀`, even where `t i` induces `l`. {lean lines 370-380}
4. The scaling exponent `A_l` is `a` times the number of even letters, since the even letters are exactly the a-places inducing `l`. {lean lines 381-391}
5. The size conditions hold: `o₀ ≤ r`, `p ≥ 13`, `p < x₁`, and `m ≤ o₀ N`. {lean lines 392-401}
6. The divisor constant satisfies `3c ≤ 12 A_l/(m p)`. {lean lines 402-405}
7. The edge bound for the Frobenius cycle gives the colength with `3c + j₀/(m² f)`, and step 6 turns it into the stated `12 A_l/(m p) + j₀/(m² f)`. {lean lines 406-414}

## About this proof
This is the single-operator step of the colength at an exceptional prime: why the Hecke operator at one marked prime `l`, scaled by `p^{A_l}`, misses only a small part of the integral source forms modulo `p^{j₀}`. The proof is a reduction to a statement about a Frobenius cycle. The a-places that induce `l` or its conjugate form one orbit under the place named by `−p^{o₀}` (the orbit lemma assumes `p` inert and `o₀` odd), and along it the letters alternate between `l` and its conjugate. Along the orbit, the embeddings of the valuation ring of `l` are Frobenius-related: each is the `p^{o₀}`-th power of the previous one modulo `p`. The work is then done by a bound for the Hecke operator on such a cycle, whose cost `3c` is checked to be at most `12 A_l/(m p)`. Exceptionality enters in several places: `o₀` odd for the orbit, `m` dividing the order of `−p` for the size conditions, and `o₀ ≤ r` for both the size conditions and the divisor-constant estimate.

## Not opened
- The edge bound for a Frobenius cycle.
- The orbit and the Frobenius congruences along it.
- The size conditions and the divisor-constant estimate.
