## What this proof uses
- Standing assumptions: admissible data `D` with large scale `b` and `n_* = 2 f t³` (6.2.103), `f` the number of infinite places; a lift index `j`; the hermitian space `W_j` and the definite space `V°`; a good form `F` on `W_j` (3.2.485); the choices `i` (6.2.100) with their functions `F_i` (6.2.101) on the adelic group of `W_j` (a real `h` acts as `(h, 1)`). {lean New.Data.goodForms} {lean New.Data.nStar} {lean New.Data.ChoiceIndex} {lean New.Data.choiceFn}
- The hypothesis: `∫ F(g) F_i(g) ⟨ζ, θ°(g, ·)⟩ dg = 0` for every choice `i` and every form `ζ` on `V°`, the integral over the adelic group of `W_j` modulo its rational points, with `⟨ζ, θ°(g, ·)⟩` the pairing of `ζ` with the theta kernel of `(W_j, V°)` (6.2.294). {lean New.Data.thetaKernelPairing}
- The conclusion (6.2.297): `F = 0`. {lean New.Data.eq_zero_of_integral_choiceFn_thetaKernelPairing}
- Choice functions (6.2.272): each `F_i` is holomorphic of weight `u − u′`, the conjugate holomorphic weight minus the kernel weight. {lean New.Data.isAdelicHol_choiceFn}
- Good forms (6.2.268, 6.2.295): the conjugate `F̄` of a good form is a rapidly decreasing form of level `M √−d`, holomorphic at every translate of the conjugate holomorphic weight. {lean New.Data.goodForms_mem_rapidOfLevel} {lean New.Rows.star_mem_rapidOfLevel} {lean New.Data.isAdelicHol_star_goodForms}
- Peaks: a peak of a bounded function is a point where its modulus exceeds half its supremum; a nonzero rapidly decreasing form has a peak. {lean New.Rows.IsPeak} {lean New.Rows.exists_isPeak_of_mem_rapidOfLevel}
- Peaks away from the cusp: at a peak of a holomorphic form whose weight has gap `1` and bounded entries, left invariant under the rational points and right invariant under its level `p`, with `p = −p̄`, the first minimum of the lattice moved by the peak is at least `(A A′)^(−1/2)`, for weight entries in `[−A, A]`, `A ≥ 2`, and imaginary parts of `p` in `(0, A′]`, `A′ ≥ 1`. {lean New.Rows.IsPeak.le_firstMinimum}
- The approximation (6.2.293): some bounded `F₀` on the real group of `W_j`, with `F₀(1) ≠ 0`, has the property that at every adelic `g` whose moved lattice has first minimum at least `(5 b^24)^(−1/2)`, some combination `Σ_i c_i F_i(g h)` is within `2 b^(−19 n_*) |F₀(1)| |h|^(6 n_*)` of `F₀(h)` for every real `h`. {lean New.Data.exists_choiceFn_approx}
- Orthogonality at every point (6.2.296): under the hypothesis, `∫ F(g h) (Σ_i c_i F_i(g h)) m(h) dh = 0` over the real points `h`, for every adelic `g` and all coefficients `c_i`, with `m` the quotient of minors of the kernel weight, given that `m` is integrable. {lean New.Data.integral_mul_sum_choiceFn_eq_zero}
- The peak bound (6.2.171): let a continuous holomorphic `G` have a peak and `K₀` be bounded; if at every peak `y` some holomorphic `K` within `δ |h|^(6 n_*)` of `K₀` has `∫ Ḡ(y h) K(h) m(h) dh = 0`, then `|K₀(1)| ≤ (4 b^(n_*) + 1) δ`. {lean New.Data.norm_apply_one_le_of_forall_isPeak}
- Its hypotheses: at most `t` indices, ordered with the signs `+1` first; the weight `u` of `G` and the weight `u′` of `m` dominant in each sign block, with gap `300 n_*`; `|u| ≤ 5 b`; and `K` of weight `u − u′`. {lean New.Data.norm_apply_one_le_of_forall_isPeak}

## Proof
1. Take `F₀` from the approximation (6.2.293); it suffices that `F̄ = 0`, so suppose `F̄ ≠ 0`. {lean lines 864-868}
2. `F̄` is rapidly decreasing of level `M √−d` (6.2.268), and its weight has gap `1`, so every peak of `F̄` is off the cusps: with `A = 5 b`, the bound on the weight, and `A′ = b^23`, a size bound for `M √−d`, its moved lattice has first minimum at least `(5 b^24)^(−1/2)`. {lean lines 869-883}
3. As `F̄ ≠ 0`, it has a peak. {lean lines 884-884}
4. The peak bound (6.2.171), whose hypotheses the weights of `F̄` and of the kernel meet, gives `|F₀(1)| ≤ (4 b^(n_*) + 1) δ`, with `δ = 2 b^(−19 n_*) |F₀(1)|`, once each peak `y` has a `K` as follows. {lean lines 885-898}
   1. The approximation gives `K(h) = Σ_i c_i F_i(y h)` within `δ |h|^(6 n_*)` of `F₀`; `K` has weight `u − u′`, as each `F_i` does (6.2.272). {lean lines 893-895}
   2. Orthogonality (6.2.296), with `m` integrable as there are at most `t` indices and the kernel weight is dominant with its gap, makes `∫ F(y h) K(h) m(h) dh` vanish, the peak bound's integral for `G = F̄`. {lean lines 896-898}
5. With `B = b^(n_*) > 10`, as `b > 10` and `n_* ≥ 1`, `(4B + 1) · 2 < B² ≤ B^19`, so `(4B + 1) δ < |F₀(1)|`, against `|F₀(1)| > 0`. {lean lines 899-907}

## About this proof
This is products span: a good form orthogonal to every product of a choice function with a theta-kernel pairing is zero. If not, its conjugate has a peak, and that peak lies away from the cusps. There the choice functions combine to approximate a fixed function `F₀` with `F₀(1) ≠ 0`, and orthogonality makes the approximants orthogonal to the form at every peak. The peak bound then makes `|F₀(1)|` at most a small multiple of itself. The analytic inputs are the approximation (6.2.293), proved beside it, and the peak bound (6.2.171), proved in the estimates for theta kernels. Its user is the injectivity of the period lift (6.2.366).

## Not opened
- The proofs of the approximation (6.2.293), of orthogonality at every point (6.2.296), of the peak bound (6.2.171), of the existence of peaks and of peaks away from the cusp.
- The definitions of good forms, rapidly decreasing forms, the weights and their gaps, the first minimum, the quotient of minors `m`, the choice functions and the theta kernel, beyond the words above.
