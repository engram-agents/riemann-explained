## What this proof uses
- Standing assumptions: a prime `ℓ`, the ring `ℤ̄_ℓ` of integers of `ℚ̄_ℓ`, and the valuation `v` on it with `v(ℓ) = 1`, valued in `[0, ∞]`. {lean New.intQpBar} {lean New.ellVal}
- The conclusion (7.4.307): given `s₀`, `m ≥ 1`, a rational `δ > 0`, finite bounds `b_i` for `i` in a finite set and `ε > 0`, there is `h₀` such that polynomials `P_i` over `ℤ̄_ℓ` in one set of at most `s₀` variables, at points `z_i` whose coordinates have valuation at least `δ`, with `v(P_i(z_i)) ≤ b_i`, give roots of unity as on the next line. {lean New.Selmer.exists_rootsOfUnity_ellVal_eval_le}
- Its roots: `ζ_u`, one for each variable `u`, of order dividing `ℓ^h₀`, with `v(ζ_u − 1) ≤ δ / m` and `v(P_i((ζ_u^j − 1)_u)) ≤ v(P_i(z_i)) + ε` for every `i` and `1 ≤ j ≤ m`. {lean New.Selmer.exists_rootsOfUnity_ellVal_eval_le}
- One exponent (7.4.289): given `s₀`, a rational `ρ > 0`, `B ≥ 0` and `ε > 0`, there is `h₀` such that finitely many polynomials `P_i` over `ℤ̄_ℓ` in one set of at most `s₀` variables, at points `z_i` whose coordinates have valuation at least `ρ`, with `Σ_i v(P_i(z_i)) ≤ B`, give roots as on the next line. {lean New.Selmer.exists_rootsOfUnity_ellVal_eval_le_add}
- Its roots: `ζ_u` of order dividing `ℓ^h₀`, with `v(ζ_u − 1) ≤ ρ` and `v(P_i((ζ_u − 1)_u)) ≤ v(P_i(z_i)) + ε` for every `i`. {lean New.Selmer.exists_rootsOfUnity_ellVal_eval_le_add}
- Roots of powers: if `z` is integral with `v(z) ≥ ρ` and `1 ≤ j ≤ m`, some integral `z′` has `(1 + z′)^j − 1 = z` and `v(z′) ≥ ρ / m`. {lean New.Selmer.exists_one_add_pow_eq}
- Substitution (7.4.294): evaluating `P` at `y` after putting a polynomial `f_u` for each variable `u` is evaluating `P` at the values `f_u(y)`. {lean New.Selmer.eval_aeval}

## Proof
1. Let `B` be the sum of `b_i` over the pairs `(i, j)` with `1 ≤ j ≤ m`; it is finite, as each `b_i` is. Take `h₀` from one exponent for `s₀`, `ρ = δ / m` (positive, as `δ > 0` and `m ≥ 1`), `B` and `ε`. {lean lines 337-343}
2. Given `P_i` and `z_i` as in the statement, let `P_{i,j}` be `P_i` with `(1 + X_u)^j − 1` put for each variable `X_u`; by substitution, `P_{i,j}(y) = P_i(((1 + y_u)^j − 1)_u)`. {lean lines 344-349}
3. Roots of powers give points `z′_{i,j}` with `(1 + z′_{i,j,u})^j − 1 = z_{i,u}` and coordinates of valuation at least `δ / m`. So `P_{i,j}(z′_{i,j}) = P_i(z_i)`, and as each `v(P_i(z_i)) ≤ b_i`, the sum of `v(P_{i,j}(z′_{i,j}))` over all pairs is at most `B`. {lean lines 350-357}
4. One exponent, for the `P_{i,j}` indexed by the pairs `(i, j)` in the same variables, gives `ζ_u` of order dividing `ℓ^h₀` with `v(ζ_u − 1) ≤ δ / m` and `v(P_{i,j}((ζ_u − 1)_u)) ≤ v(P_{i,j}(z′_{i,j})) + ε`, which is `v(P_i(z_i)) + ε` by step 3. {lean lines 358-363}
5. As `P_{i,j}((ζ_u − 1)_u) = P_i((ζ_u^j − 1)_u)`, this is the claim. {lean lines 364-365}

## About this proof
This lemma extends the case of one exponent (7.4.289) to the first `m` powers of the roots at once. It puts `(1 + X_u)^j − 1` for each variable `X_u`: the value of `P_i` at `(ζ_u^j − 1)_u` is then the value of the new polynomial `P_{i,j}` at `(ζ_u − 1)_u`, so one family of roots serves all `m` powers. The given points are pulled back by `j`-th roots `1 + z′` of `1 + z`, where `z′` is only known to have valuation at least `δ / m`; that is why the roots come with `v(ζ_u − 1) ≤ δ / m` rather than `δ`. The case of one exponent asks for a bound on the sum of the valuations, so the bounds `b_i` are added over all pairs `(i, j)`, a finite sum as each `b_i` is finite. Its user is the general twisting theorem (7.4.308), which needs the first `m` powers of one twist to keep the Selmer lengths and the Stickelberger valuations at once.

## Not opened
- The proofs of the case of one exponent (7.4.289), of roots of powers and of substitution.
- The definitions of `ℤ̄_ℓ` and of the valuation `v`, beyond the words above.
