## What this proof uses
- Standing assumptions: those of the statement; notation as on the file's card, with `s𝔭 = c_B c_ss⁻¹ #Ḡ e₀ s 𝒫`, `E₃ = f a log³ b`, and every gain sum over the non-split primes below `x₁`.
- Short forms span: the ramified source forms are spanned by those whose values are integral at every `p`-adic place and whose conjugate values all have squared norm at most `exp E₃`. {lean New.Data.span_isShort_ramifiedSourceForms_eq_top}
- The seesaw identity: for each twist there is ONE chain datum `Ψ` such that, for every ramified `φ`, the lower chain of `z = c_ss⁻¹ 𝒫 φ` is the composite lift of `φ` by `Ψ`; used at the trivial twist. {lean New.Data.exists_lowerChain_poincare_eq}
- Size of the composite lift, for a chain datum of the trivial twist: if every conjugate value of `φ` has squared norm at most `e^B`, those of its composite lift are at most `exp(B + main − m rem + 2 Σ_p gain_p log p + E₃)`. {lean New.Data.weylNormSq_compositeLift_le}
- Size of the good part: if the conjugate values of the lower chain of `z` have squared norm at most `e^B`, the lift of `#Ḡ e₀ s z` has `‖·‖²_σ ≤ exp(x⁹⁹ + B)`. {lean New.Data.normSqAt_goodProjTranslate_le}
- The factor `c_B`: `c_B = ∏_l l^(−g_l)` over the non-split primes below `x₁` and the level `N`, with `g_l = ⌊gain_l − err_l⌋`, and `log c_B ≤ −Σ_l gain_l log l + E₃ + b`. {lean New.Data.log_invGainFactor_le}

## Proof
1. By the spanning of short forms, it suffices to bound the lifts of the images of a short form `φ`; such a `φ` is integral at every place. {lean lines 258-264}
2. By the seesaw identity, the lower chain of `z = c_ss⁻¹ 𝒫 φ` is the composite lift of `φ` by a chain datum. {lean lines 265-268}
3. By the size of the composite lift, every conjugate value of that chain has squared norm at most `exp(E₃ + β)`, `β = main − m rem + 2 Σ_l gain_l log l + E₃`. {lean lines 269-277} {ai}
   Once simplified, the exponent holds no actual prime sum: the identity `main − m rem + 2 Σ_l gain_l log l = m #Φ_a s_main + m k Σ_τ s_∞(κ(τ))` leaves only the expected mean `s_main` and the sizes of derivatives. The bound is written with the gains, which are the actual prime sums, added; step 5 subtracts them, and what is left shows the remainder.
4. Passing to the target form `y = #Ḡ e₀ s z` adds `x⁹⁹`: `‖Θ₁ y‖²_σ ≤ exp(x⁹⁹ + E₃ + β)`. {lean lines 278-281}
5. Scaling by `c_B` multiplies by `c_B² ≤ exp(−2 Σ_l gain_l log l + 2E₃ + 2b)`; the gains cancel, and `x⁹⁹ + 4E₃ + 2b ≤ f a log⁴ b` gives `‖Θ₁ s𝔭 φ‖²_σ ≤ exp(main − m rem + f a log⁴ b)`. {lean lines 282-286} {ai}
   This is where the remainder enters the main inequality. Dividing by `c_B` removes the gains, so the bound is the size of the lift less the divisibility asked of it, and the actual less the expected divisibility is `m rem`. That the scaled forms stay integral is not proved here: it is the divisibility of the composite lift, used in Theorem A (b).

## About this proof
Theorem A (a) says that the source is spanned by integral forms whose images under every translate have short untwisted lifts: squared norm at most `exp(main − m rem + f a log⁴ b)` at every conjugate. In the main inequality it is the upper bound on size, and the only place where the remainder enters. The proof is short: it composes the seesaw identity, which turns the lower chain of the Poincaré series into a composite lift, with the size bound of that lift, and then divides by `c_B`. Divisibility enters this proof only as numbers fixed in advance, the gains in `c_B`. What makes dividing by them legitimate, the divisibility of the composite lift at each prime, belongs to Theorem A (b). So the remainder enters as divisibility, not as size, and its depth lies in two inputs: the size of the composite lift and its divisibility.

## Not opened
- The proof that short forms span (its comment names a ramifying operator), and the proofs of the seesaw identity and of the size of the good part.
- The proof of the size of the composite lift beyond the identity for its exponent.
- How the scale inequalities give `x⁹⁹ + 4E₃ + 2b ≤ f a log⁴ b`.
