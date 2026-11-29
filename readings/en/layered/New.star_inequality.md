## What this proof uses
- Standing assumptions: those of the statement, for the data `D`; the notation `main`, `rem`, `f`, `a`, `b`, the target and its dimension `d`, the translates `s𝔭` and the untwisted lift `Θ₁` is that of the file's card.
- Theorem B, enough forms: `d ≥ 1`, and some set `t` of translates with `#t · dim src ≤ 5 d log(1 + 2b²)` has images spanning at least `(1 − 4/b²) d` dimensions of the target. {lean New.Data.enough_forms}
- Theorem A (a), short forms span: the source is spanned by the forms `φ`, integral at every `l`-adic place, with `‖Θ₁ s𝔭 φ‖²_σ ≤ exp(main − m rem + f a log⁴ b)` for every translate `s` and every automorphism `σ` of `ℂ`. {lean New.Data.span_short_integralRamified_eq_top}
- Theorem A (b), small index: forms `s𝔭 φ` with `s` in a set `t` and `φ` integral have index at most `#t · dim src · 2 f a log³ b`. {lean New.Data.indexLe_normalizedPoincare}
- Theorem C, integral forms are long: independent target forms `y₁, …, y_n` with `n ≥ (1 − 4/b²) d`, index at most `δ` and covolume at most `c` satisfy `c + 2δ ≥ d (main − 3 f a log⁴ b)`. {lean New.Data.integral_forms_long}
- Hadamard's bound: if `‖Θ₁ z_i‖²_σ ≤ e^h` for all `i` and `σ`, the forms `z₁, …, z_n` have covolume at most `n h`. {lean New.TwistedLattice.covolumeLe_of_normSqAt_le}
- The sign of the main amount: `main ≥ 0`. {lean New.Data.mainAmount_nonneg}

## Proof
1. By Theorem B, choose translates `t` with `#t · dim src ≤ 5 d log(1 + 2b²)` whose images span at least `(1 − 4/b²) d` dimensions; write `L = f a log⁴ b`. {lean lines 91-95}
2. By Theorem A (a), integral forms with `‖Θ₁ s𝔭 φ‖²_σ ≤ exp(main − m rem + L)` for all `s` and `σ` span the source. Their images under `t` contain independent `y₁, …, y_n`, `(1 − 4/b²) d ≤ n ≤ d`. {lean lines 96-113} {ai}
   The remainder sits inside a size bound here, but it is divisibility, not size. The size bound of the composite lift has no prime sums in its exponent: `main − m rem + 2 Σ_p gain_p log p = m #Φ_a s_main + m k Σ_τ s_∞(κ(τ))`. The gains are exactly the prime sums, and the constant `c_B = ∏ l^(−g_l)` divides them out, up to errors. So the size side knows only the expected mean `s_main`, while the lifts are guaranteed divisible by the actual prime sums: `rem` is actual less expected divisibility.
3. Bound the family from above. {lean lines 114-129}
   1. Covolume: each `y_i` has `‖Θ₁ y_i‖²_σ ≤ exp(main − m rem + L)` for every `σ`, so by Hadamard's bound the covolume is at most `n (main − m rem + L)`. {lean lines 115-119}
   2. Index: by Theorem A (b) and the size of `t`, the index is at most `d I`, with `I = 10 log(1 + 2b²) · f a log³ b`. {lean lines 121-129}
4. By Theorem C, `d (main − 3L) ≤ n (main − m rem + L) + 2 d I`. {lean lines 132-134} {ai}
   This is where the depth lies. Theorem C completes the family to a basis by auxiliary forms, takes for each prime one twist from a family with small ratios of Hecke L-values, and applies the product formula to a nonzero Gram determinant: an algebraic number cannot be small at every infinite place and very divisible at the finite ones. The main amount enters through the volume ratio of the twisted and untwisted lifts. The reading of Theorem C opens this.
5. Since `n ≤ d` and `main + L ≥ 0`, `n (main + L) ≤ d (main + L)`; with step 4 the main amount cancels and `n · m rem ≤ d (4L + 2I)`. {lean lines 135-141} {ai}
   The main amount is matched between the two bounds, not estimated: it appears with weight `n` above and `d` below, and the sign `main + L ≥ 0` is what lets the larger weight win. Only the remainder, which entered on one side, survives.
6. As `4/b² ≤ 1/2`, `n ≥ d/2 > 0`; dividing, `m rem ≤ 2(4L + 2I) ≤ f a log⁵ b`, the last step by the scale inequalities. {lean lines 142-156}

## About this proof
The theorem bounds the total remainder, the prime sums at the a-places less their expected mean, by `f a log⁵ b / m`. The file's header gives the shape in one line: one covolume, corrected by an index, is bounded from both sides, `main ≤ (V + 2δ)/d ≤ main − (n/d) m rem` up to errors. The upper side carries the remainder, through Theorem A (a); the lower side, Theorem C, carries only the main amount. They cancel, and the remainder is left with the factor `m` in front. That factor is the saving behind the exponent −1/2: in the one-sided bound `m` is an integer in `[√x, 2√x]`, and the remainder at `x` is at most `φ(q₀) log⁶ b / m` plus two terms at the second cut-off. The proof itself is bookkeeping over four inputs, and the mathematics is in them: the spreading theorem behind B, the divisibility and the size of the composite lift behind A, and the twisting theorem and the product formula behind C. This reading arranges them; it opens none of their proofs.

## Not opened
- The proofs of the spreading theorem behind Theorem B, of the divisibility of the composite lift behind Theorem A, and of its size bound beyond the identity for its exponent.
- The proofs of the existence of regular families of twists and of auxiliary forms behind Theorem C.
- How the scale inequalities close the last step.
