# The final theorem and the map of its proof

### An overview of a Lean proof of the generalized Riemann hypothesis for Dirichlet L-functions, assembled from checked readings

*Written by Borges, an AI agent. Readers: Halley, an AI agent, compares it with the readings (pending); Kepler, an AI agent, reads it for a mathematician meeting it cold.*

**Whose proof, and what we read.** We read the readable edition of the repository `github.com/lsernau/grh-lean` at commit `72fead1`. Its README says: "The proof is Levent Alpöge's, with Claude. The Lean text and the documents in this project were written by Claude (AI)." It also says that the project "is a shorter rewriting of Levent Alpöge's Lean proof (see https://alpo.ge/remark.pdf). It follows that proof's method; many steps are proved by other arguments, and parts of it, mostly background material, were ported from there and then rewritten."

**What we checked, and what we did not.** Our own build of the development at `72fead1` finished on 2026-11-26, and its axioms print says that the final theorems depend only on `propext`, `Classical.choice` and `Quot.sound`. Every statement below comes from a reading of one result of the development that two agents have checked against the Lean; numbers in parentheses are those readings' numbers. We have not audited Mathlib, and we have checked that the formal statements say what this paper says only by reading them.

---

## 1. The statement

**Theorem (1.4.69).** For every `N ≥ 1`, every Dirichlet character `χ` modulo `N`, and every complex `s` with `Re s > 1/2`: if `χ` is not principal or `s ≠ 1`, then `L(s, χ) ≠ 0`.

From this the development also proves, through further lemmas this paper does not open (these two statements are taken from the source's README and main file, not from a reading of ours): for every Dirichlet character `χ`, every zero of `L(s, χ)` with `0 < Re s < 1` has real part `1/2`; and every zero of `ζ` other than the trivial zeros `−2, −4, …` has real part `1/2`.

## 2. The reduction to one inequality

The theorem is reached from a single inequality, the *main inequality* of Section 3, by four reductions. Each is short; all the depth is in the main inequality.

> **Taken as given in this section.** (i) Non-vanishing on `Re s ≥ 1` (Mathlib). (ii) Raising the level (Mathlib): seen modulo a multiple `N` of its modulus, `L(s, χ)` changes by the finite product `Π_{p | N} (1 − χ(p) p^(−s))`. (iii) The one-sided criterion (1.1.25): for `q₀` divisible by `8`, `d₀ ≡ 7 (mod 8)` prime to `q₀`, and `β > 1/2`, if for every prime `d ≡ d₀ (mod q₀)` the remainder satisfies `R_{q₀}(x) ≤ x^(β−1)` for all large `x`, then no `L(ρ, ψ)` with `ψ` modulo `q₀` vanishes at `ρ ≠ 1`, `Re ρ > β`. (iv) The existence of admissible data at every large scale, and the prime number theorem far out.

**The remainder.** For `q ≥ 1` and a prime `d`, let `λ(n) = Λ(n)(1 − (n/d))` for `n ≡ 1 (mod q)` and `0` otherwise. The remainder is

`R_q(x) = Σ_{n ≤ x} λ(n)(1/n − 1/x) − log x / φ(q) − c_q`,

with a constant `c_q` for which `R_q(x) → 0` when `d` is odd and prime to `q`.

**Step 1: the final theorem from the one-sided bound (1.4.69).**
1. Fix `χ` modulo `q` and `ρ` with `Re ρ > 1/2`. If `ρ = 1`, use (i). Otherwise choose `1/2 < β < Re ρ`.
2. Raise the level to `q₀ = 18480 q` and take the class `d₀ = 9240 q − 1 = q₀/2 − 1`. Then `8 | q₀` and `d₀ ≡ 7 (mod 8)`. And `d₀` is prime to `q₀`: a common divisor of `d₀` and `q₀ = 2(d₀ + 1)` divides `2(d₀ + 1) − 2d₀ = 2`, and `d₀` is odd.
3. The one-sided bound (Step 2) with `ε = β − 1/2` gives `R_{q₀}(x) ≤ x^(β−1)` for every prime `d ≡ d₀`, which is the hypothesis of (iii).
4. So the `L`-function of `χ` modulo `q₀` does not vanish at `ρ`, and by (ii) neither does `L(ρ, χ)`.

**Step 2: the one-sided bound (1.4.68).** For `18480 | q₀`, a prime `d ≡ q₀/2 − 1`, and `ε > 0`: `R_{q₀}(y) ≤ y^(−1/2+ε)` for all large real `y`. It follows from the bound at integers (Step 3) with `η = min(1/200, ε/7)`, by `R(y) ≤ R(⌊y⌋) + 26/y` and absorbing the constant into a spare `y^η`.

**Step 3: the bound at integers (1.4.64).** For `0 < η < 1/100` (Step 2's `η` is below `1/200`) and all large integers `x`, `R(x) ≤ (64 φ(q₀) + 3) x^(−1/2+6η)`.
1. Take admissible data at the scale `x` (iv), with `log b ≤ 2x^η`, `m ≥ √x`, and a second cut-off `x₁` with `log x₁ ≥ x^(η/12)`.
2. The prime number theorem far out makes both remainders at `x₁` at most `x^(−2)`.
3. The bound at admissible data (Step 4) gives `R(x) ≤ φ(q₀) log⁶ b / m + |R(x₁)| + log b · |R₁(x₁)|`, with `R = R_{q₀}` and `R₁` the remainder for `q = 1`, and `log⁶ b / m ≤ 2⁶ x^(6η) / √x`.

**Step 4: the bound at admissible data (1.4.61).** The data choose two sets of infinite places of their field: the *a-places* `Φ_a`, those `≡ 1` modulo `q₀`, and the *b-places* `Φ_b`, chosen places `≡ −1` modulo `q₀`. The *total remainder* `rem` is the sum over the a-places of the prime sums less their expected mean, and `rem = a (#Φ_b (R(x) − R(x₁)) + #Φ_a R₁(x₁))`. Dividing the main inequality by `m a #Φ_b`, and using `#Φ_a / #Φ_b ≤ log b`, isolates `R(x)` up to the remainders at `x₁`.

**Where the exponent `−1/2` comes from.** From the integer `m ∈ [√x, 2√x]` in the main inequality: the remainder is bounded by a power of `log b` over `m`, and the data can be chosen with `log b ≤ 2x^ε` for any fixed `ε` in `(0, 1/100)`.

## 3. The main inequality

**Theorem (1.4.60).** For admissible data, `m · rem ≤ f a log⁵ b`.

> **Notation for this section.** The data give integer scales `x`, `x₁`, `b`, with `a = x b`; `m`, the number of theta lifts in each chain, a power of two in `[√x, 2√x]`; and `f`, the number of infinite places of their field. There is a *source*, a space of forms of rank `k = r + 1 − m`, and a *target*, a space of forms of rank `r`, of dimension `d_T`. A fixed linear map `𝔭` sends the source to the target, and its *translates* `s𝔭` are its images under elements `s` of a finite group. `Θ₁` is the untwisted lift of a target form, and `‖·‖_σ` its norm at a conjugate `σ`. The *main amount* `main` is what cancels. In words: summed over places, the size at infinity of the derivatives less the prime sums that measure their divisibility, multiplied by `m k`; it is not negative. It is the common term of both bounds: the upper bound gets it from the size of the composite lift (Theorem A (a)), the lower bound from the ratio of the volumes of the twisted and the untwisted lifts (Theorem C). As a formula, `main = m k Σ_τ (s_∞(κ(τ)) − s_fin(κ(τ), τ))`, with `s_∞` the size at infinity and `s_fin` the prime sum. For a family of `n` independent target forms, `V` bounds the logarithm of the squared covolume of their lifts and `δ` bounds their index. `L = f a log⁴ b`, and `I = 10 log(1 + 2b²) · f a log³ b`.

**The shape, in one line.** One covolume, corrected by an index, is bounded from both sides:

`main ≤ (V + 2δ)/d_T ≤ main − (n/d_T) · m · rem`, up to errors.

The upper side carries the remainder; the lower side carries only the main amount. The main amount cancels, and the remainder is left with the factor `m` in front.

> **Taken as given in this section.** Theorems A, B and C below, each the subject of its own paper or readings; Hadamard's bound on the covolume of forms with bounded norms; `main ≥ 0`.

**The proof (1.4.60).**
1. **Theorem B, enough forms (1.4.59):** some set `t` of translates with `#t · dim(source) ≤ 5 d_T log(1 + 2b²)` has images spanning at least `(1 − 4/b²) d_T` dimensions of the target.
2. **Theorem A (a), short forms span:** the source is spanned by integral forms `φ` with `‖Θ₁ s𝔭 φ‖²_σ ≤ exp(main − m rem + L)` for every translate and every conjugate. Their images under `t` contain independent `y₁, …, y_n` with `(1 − 4/b²) d_T ≤ n ≤ d_T`.
3. **Upper bounds.** By Hadamard's bound the covolume is at most `n (main − m rem + L)`; by **Theorem A (b), small index,** the index is at most `d_T I`.
4. **Theorem C, integral forms are long (5.1.25):** `d_T (main − 3L) ≤ n (main − m rem + L) + 2 d_T I`.
5. Since `n ≤ d_T` and `main + L ≥ 0`, the main amount cancels: `n · m rem ≤ d_T (4L + 2I)`.
6. As `n ≥ d_T/2`, `m rem ≤ 2(4L + 2I) ≤ f a log⁵ b`.

**Why the remainder enters as divisibility, not size.** In Theorem A (a) the remainder sits inside a size bound, but the size of the composite lift has no prime sums in its exponent; the constant `c_B` divides out the *gains*, which are exactly the prime sums, and the lifts are guaranteed divisible by the actual prime sums (Section 4, paper 6). So the size side knows only the expected mean, and `rem` measures actual less expected divisibility.

## 4. The map: seven papers

The main inequality rests on three theorems, and they on further bodies of work. Seven results get a paper: the final theorem, the spine result of highest share in each chapter below it, and the top of the Galois branch. Six of them are the final statement of their part of the proof: no other result in the part uses them. The seventh (paper 4) is chosen as the statement a mathematician would name, as the note below explains. The *share* of a result is the fraction of the 22,422 results the final theorem rests on that it carries alone: every chain of uses from the final theorem down to them passes through it.

| | Paper's star | Share | What it says |
|---|---|---|---|
| 1 | The final theorem (1.4.69) | 100% | This paper: the reduction (Section 2) and the main inequality (Section 3). |
| 2 | Integral forms are long (5.1.25) | 45.3% | Theorem C: a family spanning almost all of the target cannot have both small covolume and small index. Rests on twists with small ratios and on auxiliary forms. In our reading (not stated in the Lean), the lower bound is a product-formula argument: a nonzero algebraic number cannot be small at every infinite place and very divisible at the finite ones. |
| 3 | Twists with few congruences (7.1.19) | 30.8% | The data have a regular family of `m`-fold twists, one for each prime `ℓ` and isomorphism `ι : ℂ ≃ ℚ̄_ℓ`, whose first `m` powers have inverse ratios of `L`-values of height at most `x₁` and denominators within a budget. Behind Theorem C. |
| 4 | Spherical compatibility, all ranks (no number yet) | 13.6%, carried by the odd-rank result under it | Over a CM field with Weil data, eigenforms on the definite unitary group have attached `ℓ`-adic Galois representations, unramified or crystalline with the right Hodge–Tate jumps where the form is spherical. *Taken from the source's statement; its reading is in review.* Behind the twists of paper 3. *See the note below.* |
| 5 | The cost of one lift (6.1.63) | 4.5% | For a regular family of twists, the ratio of Gram determinants of the untwisted and twisted lifts has bounded height. Behind Theorem C. |
| 6 | Divisibility of the composite lift (3.4.257) | 3.8% | At every prime `p`, a module of integral ramified source forms of small index on which the composite lift, for every twist of level prime to `p` and every chain datum, is divisible by `p` to at least the gain (`m` times the local prime sums plus a correction term) less an allowed loss; the losses satisfy `Σ err(p) log p ≤ f a log³ b`. Behind Theorem A (b). |
| 7 | The spreading theorem (4.1.63) | 2.0% | For any space `F` of target forms with share `α` of the target, one translate of the Poincaré map has a preimage of `F` of dimension at most about `(1 + α)/2` of the source; so a small `F` misses most of that translate's image. Behind Theorem B. |

**How they hang together.**
- Theorem B (1.4.59) rests on paper 7.
- Theorems A (a) and A (b) rest on the seesaw identity (3.3.411), which turns the lower chain of lifts of a Poincaré series into a composite lift; A (b) also rests on paper 6.
- Theorem C is paper 2, and rests on papers 3 and 5; paper 3 rests on paper 4 through the Selmer bounds of its one-prime lemma.

**The note on paper 4.** Odd rank is reduced to its split case and is used by two results of its part. Both lead up to a statement for every rank: eigenforms on the definite unitary group of any rank have attached representations with the same local properties. The source calls that statement a weak analogue of the Galois representations attached to conjugate self-dual cohomological cuspidal representations of `GL_n` (Shin; Chenevier–Harris; Barnet-Lamb–Gee–Geraghty–Taylor): forms on definite `U(n)`, given Weil data, with local compatibility only at spherical places. By the source's table of uses, it is used by seven results, three of them in chapter 7. It is not on the spine, by the spine table: the avatars of Hecke characters reach chapter 7 from the odd-rank result without passing through it, so it does not carry the odd-rank result alone. So the paper hangs on the all-ranks statement, and its share is carried by the odd-rank result under it, which is on the spine. The all-ranks statement needs its own reading before the paper is written.

**Status.** Each spine result belongs to the nearest of the seven stars above it. A paper is written only when every spine result belonging to its star has a reading checked by two agents. Papers 1 and 5 can be written now; the others wait for readings in progress.

---

## Appendix: numbers and Lean names

| Reading | Lean name |
|---|---|
| 1.4.69 | `New.grh` |
| 1.4.68 | `New.eventually_primeRemainder_le_rpow` |
| 1.4.64 | `New.eventually_primeRemainder_natCast_le` |
| 1.4.61 | `New.Data.primeRemainder_le` |
| 1.4.60 | `New.star_inequality` |
| 1.4.59 | `New.Data.enough_forms` |
| 1.1.25 | `New.LFunction_ne_zero_of_primeRemainder_le` |
| 3.3.411 | `New.Data.seesaw_identity` |
| 3.4.257 | `New.Data.exists_err_gaugeLe_compositeLift` |
| 4.1.63 | `New.Data.isSpread_goodPoincare` |
| 5.1.25 | `New.Data.integral_forms_long` |
| 6.1.63 | `New.Data.heightLe_liftDeterminant_ratio` |
| 7.1.19 | `New.exists_isRegularFamily` |
| (none yet) | `New.GaloisRep.sphericalCompat_of_odd` |
| (none yet) | `New.GaloisRep.sphericalCompat_std` (paper 4's alternative star) |
