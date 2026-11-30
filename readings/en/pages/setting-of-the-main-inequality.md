# The setting of the main inequality

*A reader's page for Theorem 1.4.60. It says in words what each object of the main inequality is, with the number of its definition. It is a guide to the definitions, not a substitute for them, and it adds no claims of its own. Source: grh-lean at 72fead10.*

## What the inequality compares

The main inequality (Theorem 1.4.60) bounds one quantity from both sides. A family of `n` target forms is chosen. `V` bounds the logarithm of the squared covolume of their lifts, and `δ` bounds their logarithmic index. Up to errors (per dimension: `f a log⁴ b` from the size, `20 log(1 + 2b²) · f a log³ b` from the index, `3 f a log⁴ b` from the covolume), with `d_T` the dimension of the target,

`main ≤ (V + 2δ) / d_T ≤ main − (n/d_T) · m · rem`.

The two outer terms differ only by `(n/d_T) · m · rem`. So the chain says that `(n/d_T) · m · rem` is at most the errors. The lower bound is Theorem C, and the upper bound comes from Theorems A and B. `main` appears on both sides and cancels. The family has `n ≥ d_T/2` members, so `n/d_T ≥ 1/2`: `m · rem` is at most twice the errors, and twice the errors are at most `f a log⁵ b`. That leaves `m · rem ≤ f a log⁵ b`.

Both bounds measure the same family:
- Theorems A (a) and B supply independent target forms `s𝔭 φ`, at least `(1 − 4/b²) d_T` of them. Each `φ` is integral, and each lift is short at every conjugate `σ`: `‖Θ₁ s𝔭 φ‖²_σ ≤ exp(main − m · rem + f a log⁴ b)`.
- Hadamard's bound turns those lengths into the covolume bound `V`, and Theorem A (b), with Theorem B's count of translates, bounds their index `δ`.
- Theorem C says that any independent family of that many target forms, with covolume at most `c` and index at most `δ`, has `c + 2δ ≥ d_T (main − 3 f a log⁴ b)`: integral forms are long.

Applied to the one family, the short upper bound and the long lower bound meet, and only `m · rem` separates them. The rest of this page says what each of these letters is.

## The data

- **Parameters** (Structure 1.3.1): a modulus `q₀`, a multiple of `18480`, and a prime `d ≡ q₀/2 − 1` modulo `q₀`. They fix the imaginary quadratic field `K = ℚ(√−d)` and its character `χ_K`.
- **Admissible data** (Structure 1.3.59) contain:
  - scales `x ≤ x₁ ≤ b` in prescribed ranges;
  - the number `m` of lifts, between `√x` and `2√x`;
  - the rank `r` of the target, between `x⁵` and `3x⁵`;
  - a CM field `E` (`K` with a root of unity of order `q₁` adjoined);
  - the principal level `M = p₀ p₁` (Definition 1.3.80) and the level `N`.

  The source has the smaller rank `k = r + 1 − m` (Definition 1.3.69). `a = x b`, `log b` is the logarithm of the largest scale, and `f` is the number of infinite places of `E`.
- **The places**: the infinite places of `E` are indexed by the residues prime to `q₁`, the Galois group `(ℤ/q₁)ˣ` of `E` over `K`. An integer `ν` acts on a place through its class in `(ℤ/q₁)ˣ`, or as the identity if `ν` is not prime to `q₁` (Definition 1.3.76). That is the meaning of `−ν σ` below.
  - An **a-place** is one that is `1` modulo `q₀` (Definition 1.3.81).
  - The **b-places** are `−1` modulo `q₀`. There are at least `#Φ_a / log b` of them, and they are sparse for the primes up to `k · 5r`.
  - The **weight** `κ(τ)` of a place is `b` at the b-places and `a/x₁` at all others.

## Where the forms live

- **Source** (Definition 3.2.435): algebraic forms on a hermitian space `X₀` over `E`, of a fixed weight and fixed by a fixed level.
  - The **ramified source forms** (Definition 3.5.44) are those whose translates by the powers of a chosen element at each prime dividing `π` (where `π π̄ = N`) sum to zero.
  - The **integral ramified forms** (Definition 1.4.47) are those integral at every prime and every `p`-adic place. Integrality is asked of these.
- **Target** (Definition 3.2.486): the good forms on a second hermitian space `Y₀`. They are the image of an idempotent `e₀` of the group algebra of the finite group `𝖦 = ∏ GL_r(𝔽_w)` (Definition 3.2.208), taken over the chosen places `w` (those dividing `p₀` or `p₁` and a fixed integer `π_M` of `E` with `π_M π̄_M = p₀ p₁`; Definition 2.2.121) (good forms, Definition 3.2.485). Its complex dimension is `d_T` (Definition 3.2.487). (`d` alone is always the prime of the parameters.)

## How forms move

- **The translates `s𝔭`** (Definition 1.4.45): for each `s ∈ 𝖦`, a linear map from the ramified source forms to the target. It takes a source form to the form on `Y₀` that represents its Bessel period (the Poincaré map, Definition 4.4.846). The result is translated by `s`, projected by `e₀`, and scaled by three factors:
  - `#𝖦`;
  - the inverse of the constant of the seesaw identity;
  - `c_B = ∏ l^(−g_l)` (Definition 1.4.36), over the small non-split primes and `N`, with `g_l = ⌊gain_l − err_l⌋`: the gains fixed in advance less their allowed errors, rounded down.
- **The lifts `Θ_ϑ`** (Definition 5.4.165): the chain of `m` theta lifts, which carries a target form from `Y₀` up to forms on `Y_m` (the lower chain, Definition 3.2.536). Here it is restricted to the target and twisted by an **`m`-fold twist** `ϑ` (Structure 1.3.255): a character of finite modulus `Q` whose tame part has order more than `m` at each place of `Q`. **`Θ₁`** is the untwisted chain. A family of target forms is independent in the target itself. Its covolume is measured through `Θ₁`, and its index through every allowed `Θ_ϑ` at once.

## How a family of target forms is measured

The target forms, with their lifts, form a **twisted lattice** (Structure 1.2.39, Definition 1.4.25). For each twist `ϑ`, the lift `Θ_ϑ` maps them into a space of forms on `Y_m`. At a place `ι` over a prime `l`, the forms integral at `ι` form a lattice. `ϑ` is allowed at `l` when the norm of its modulus is prime to `l`.

- **Covolume at most `c`** (Definition 1.2.52): for every automorphism `σ` of `ℂ`, the Gram determinant of the conjugated lifts `σ Θ₁ y_i` has absolute value at most `exp c`.
- **Index at most `δ`** (Definition 1.2.42): there are losses `δ_l ≥ 0` with `Σ δ_l log l ≤ δ`. At each place `ι` over `l`, some matrix carries the family into the vectors integral at `ι` for every allowed twist, with determinant of valuation at most `δ_l`. This is a logarithmic index: `δ` is a sum of `log l` weights, not an index itself.

## The amounts

- **The size of a derivative** `s_∞(j) = log j! + j log(M/Ω)` (Definition 1.3.86): the logarithmic size of a derivative of order `j`. Here `M = p₀ p₁` and `Ω = exp(γ − Re L′/L(1, χ_K)) · 2π / rd_E`, (Definition 1.3.22), with `rd_E` the root discriminant of `E` (Definition 1.3.68). The derivatives in question are jets of theta functions, whose divisibility at the primes Theorems 2.4.181 and 2.4.182 control. This page does not open how their orders are tied to the weights.
- **The prime sum** `s_fin(y, σ) = Σ_{1 ≤ ν ≤ a} Λ_K(ν) (y/ν − κ(−νσ))₊` (Definition 1.3.84), with `Λ_K = Λ · (1 − χ_K)`. This is the same weight `Λ_K` as in the remainder `R_q` of the prime number theorem (Definition 1.1.4), where it is restricted to `n ≡ 1` modulo `q`. `Λ_K` vanishes at the powers of primes that split in `K`, so only non-split primes contribute. At such a prime `p`, the theta kernel of a standard datum multiplies the `p`-adic gauge by at most `p^−(D − e)`, with `D` the predicted divisibility and `e` a logarithmic error (Lemma 3.1.45). In the source's words, the prime sum measures the guaranteed divisibility of the derivative. The divisibility asked of the chain at each prime is the gain `gain_l` (Definition 3.5.3).
- **The direction amount** `Σ_σ (s_∞(κ(σ)) − s_fin(κ(σ), σ))` over all infinite places (Definition 1.3.87): size less guaranteed divisibility, place by place.
- **`main`** (Definition 1.4.3) is `m k` times the direction amount, where `k` is the rank of the source. Over the `m` lifts, it is the logarithmic size of the derivatives less the divisibility the prime sums guarantee. Up to errors, `(V + 2δ)/d_T` lies between `main` and `main − (n/d_T) m rem`. So, up to the errors, `main` is the common value of the two bounds when `rem = 0`. It enters both bounds and cancels between them.
- **The expected prime sum** `s_main = a (log(a/κ̄) + c₁)` (Definition 1.4.4): the main term of the mean of `s_fin(a, τ)` over the a-places. Here `κ̄` is the geometric mean of the weights and `c₁` is a constant of `K`.
- **`rem`** (Definition 1.4.5) `= Σ_τ (s_fin(a, τ) − s_main)`, summed over the a-places: the weighted prime sums less their expected value. The main inequality bounds `m · rem`. Through Lemma 1.4.14 and Lemma 1.4.61, the bound on `rem` becomes a one-sided bound on the remainder `R_{q₀}(x)` of the prime number theorem in the class `1` modulo `q₀`, up to the remainders at the second cut-off: `R_{q₀}(x) ≤ φ(q₀) log⁶ b / m + |R_{q₀}(x₁)| + log b · |R₁(x₁)|`.

## Why `m` matters

`m ≈ √x` is the length of the chain of lifts. The upper bound for the short forms carries `exp(−m · rem)`, while the lower bound for integral forms carries no remainder. When `main` cancels, the remainder is therefore left with the factor `m`: `m · rem ≤ f a log⁵ b`, so `rem ≤ f a log⁵ b / m`.
