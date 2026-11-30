## What this proof uses
- Standing assumptions: a CM field `E`, a prime `ℓ`, the valuation `v` with `v(ℓ) = 1`, and the ring `O` of integers of a finite Galois extension of `ℚ_ℓ`, with lengths scaled so that `O / ℓ` has length `1`; a finite set `S₀` of places of `E` and an element `g₀` of `Gal(ℚ̄/E)`.
- The hypotheses: finitely many Selmer data `T i` (7.4.22) and Stickelberger systems `Y k` (7.4.206); `S₀` contains the places above `ℓ`; `g₀` is inertial at a place of `S₀` prime to `ℓ`; the torsion level of `O` is large for the data (7.4.258); `m ≥ 1` and `ε > 0`. {lean New.Selmer.SelmerDatum} {lean New.Selmer.StickelbergerSystem} {lean New.Selmer.IsTorsionLevel}
- The conclusion: there are a set `Q` of primes and a character `ψ` of `Gal(ℚ̄/E)` such that `Q` is auxiliary for `S₀` (7.4.3) and each `ψ^j`, `1 ≤ j ≤ m`, is a small twist for `ε` and `Q` (7.4.290). {lean New.IsAuxiliary} {lean New.Selmer.IsSmallTwist}
- Small twists (7.4.290): `χ` comes by `y ↦ y / ȳ` from an idele class character of tame level `Q` trivial above `ℓ`, has `ℓ`-power order and is ramified at every prime of `Q`; and the bounds of the next line hold. {lean New.Selmer.IsSmallTwist}
- Their bounds: the Selmer group of each `T i` twisted by `χ` has length at most `β_T + ε`; `v(χ(Θ_Q)) ≤ β_Y + ε` for each `Y k`; and `Σ v(χ(γ_w) − 1) ≤ ε` over the primes `w` of `Q` and their conjugates, for tame generators `γ_w`. {lean New.Selmer.IsSmallTwist}
- Smaller `ε` (7.4.291): a small twist for `ε` is one for every larger `ε′`. {lean New.Selmer.IsSmallTwist.mono}
- Twist polynomials (7.4.261, 7.4.259): there is `s₀ ≥ 1` such that, for every rational `δ > 0` with `s₀ δ < 1` and every large level `L`, there are at most `s₀ / 2` auxiliary primes `𝔮`, maps `λ_𝔮` to `ℤ/ℓ^L`, and a polynomial `P` and a point `z` for each datum and system, as on the next line. {lean New.Selmer.exists_twistPolynomials} {lean New.Selmer.TwistPolynomials}
- Their polynomials: each `P` is over `ℤ̄_ℓ` in the variables `X_𝔮`; the coordinates of `z` have valuation at least `δ`, and `v(P(z)) ≤ β_s + s₀ δ`, with `β_s` the `β_T` of a datum or the `β_Y` of a system. {lean New.Selmer.TwistPolynomials}
- A small radius (7.4.296): for `s₀` and `η > 0` there is a rational `δ > 0` with `s₀ δ ≤ η`. {lean New.Selmer.exists_nnrat_mul_le}
- Roots of unity (7.4.307): for `s₀`, `m ≥ 1`, `δ > 0`, finite bounds `b_i` and `η > 0` there is `h₀` such that integral polynomials `P i` in at most `s₀` variables, at points of valuation at least `δ` with `v(P i (z i)) ≤ b_i`, give roots of unity as on the next line. {lean New.Selmer.exists_rootsOfUnity_ellVal_eval_le}
- Its roots: `ζ_u` of order dividing `ℓ^h₀`, with `v(ζ_u − 1) ≤ δ / m` and `v(P i ((ζ_u^j − 1)_u)) ≤ v(P i (z i)) + η` for `1 ≤ j ≤ m`. {lean New.Selmer.exists_rootsOfUnity_ellVal_eval_le}
- Powers of a root: for `ζ` of `ℓ`-power order with `v(ζ − 1) ≤ δ / m` and `δ < 1`, `v(ζ^j − 1) ≤ δ` for every `1 ≤ j ≤ m`. {lean New.Selmer.ellVal_pow_sub_one_le}
- The twist (7.4.297, 7.4.300): for `ℓ^L`-th roots of unity `ζ_𝔮`, `ψ = ∏ ζ_𝔮^(λ_𝔮)`; its `j`-th power is the twist of the `ζ_𝔮^j`. {lean New.Selmer.TwistPolynomials.twist} {lean New.Selmer.TwistPolynomials.twist_pow}
- Small from the polynomials (7.4.306): for `ℓ^L`-th roots of unity `ζ_𝔮`, if `S₀` contains the places above `ℓ`, all `v(ζ_𝔮 − 1) ≤ δ`, `s₀ δ ≤ ε < 1`, and the polynomials at `(ζ_𝔮 − 1)_𝔮` have valuation at most `β_T + ε` and `β_Y + ε`, then the twist of the `ζ_𝔮` is a small twist. {lean New.Selmer.TwistPolynomials.isSmallTwist_twist}

## Proof
1. It suffices to take `ε < 1`: otherwise the case `ε = 1/2` gives a small twist for `1/2`, hence for `ε` (7.4.291). {lean lines 400-402}
2. Take `s₀` from the twist polynomials (7.4.261). {lean lines 404-406}
3. Take a rational `δ > 0` with `s₀ δ ≤ ε / 2` (7.4.296); then `s₀ δ < 1`, since `ε < 1`. {lean lines 407-409}
4. Take `h₀` from the roots of unity (7.4.307) for the finite bounds `β_s + 1`, which `v(P(z)) ≤ β_s + s₀ δ` stays under as `s₀ δ < 1`, and for `ε / 2`. {lean lines 410-414}
5. Take a level `L ≥ h₀` with twist polynomials: primes `Q`, polynomials `P` and points `z`, one for each datum and system. {lean lines 415-418}
6. The points have coordinates of valuation at least `δ`, `v(P(z)) ≤ β_s + s₀ δ ≤ β_s + 1`, and there are at most `s₀` primes; so the roots of unity give `ζ_𝔮` with `v(ζ_𝔮 − 1) ≤ δ / m` and `v(P((ζ_𝔮^j − 1)_𝔮)) ≤ v(P(z)) + ε / 2` for `1 ≤ j ≤ m`. {lean lines 419-432}
7. As `L ≥ h₀`, the `ζ_𝔮` are `ℓ^L`-th roots of unity, and `v(P((ζ_𝔮^j − 1)_𝔮)) ≤ β_s + s₀ δ + ε / 2 ≤ β_s + ε`. {lean lines 433-445}
8. Take `ψ` the twist of the `ζ_𝔮`; then `ψ^j` is the twist of the `ζ_𝔮^j` (7.4.300), with `v(ζ_𝔮^j − 1) ≤ δ` by the powers of a root, as `δ < 1`, so it is a small twist (7.4.306); and `Q` is auxiliary. {lean lines 446-452}

## About this proof
This is the general twisting theorem: given finitely many Selmer data and Stickelberger systems, there is one anticyclotomic character `ψ` of tame level an auxiliary set `Q` whose first `m` powers all keep the Selmer lengths and the Stickelberger valuations within `ε` of their numbers `β_T` and `β_Y`, while ramifying only a little at `Q`. The arithmetic is in the twist polynomials (7.4.261): their values at the points `(ζ_𝔮 − 1)` control the Selmer lengths and are the values of the twist at `Θ_Q`. This proof only chooses the constants in order, `s₀`, then the radius `δ`, then `h₀`, then the level, and finds roots of unity close enough to the given points for all data, systems and powers at once (7.4.307). Its user is the twist for the `m`-fold Selmer bound (7.4.363).

## Not opened
- The proofs of the twist polynomials (7.4.261), the roots of unity (7.4.307) and of small from the polynomials (7.4.306).
- The definitions of Selmer data, Stickelberger systems, their numbers `β_T` and `β_Y`, auxiliary primes and the torsion level, beyond the words above.
