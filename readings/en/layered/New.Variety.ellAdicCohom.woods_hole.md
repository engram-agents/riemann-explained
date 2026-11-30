## What this proof uses
- Standing assumptions: a ring `A`, a field `E` of characteristic `0` that is an `A`-algebra, a subalgebra `R` of `E`, an algebraically closed field `k` over `E` with an embedding in `ℚ̄_p`; schemes `W` and `Y` over `R`; numbers `n`, `h`; maps `u_i : W → Y` for `i` in an index set `I`, and coefficients `b_i ∈ k`, almost all zero.
- The hypotheses: `Y` is proper over `R`; the `E`-algebra points of `Y` and the `k`-algebra points of `W` have atlases of dimension `n`; `W` has a projective embedding; and if `h ≤ n`, then for every degree `q ≤ n` and every Hodge class `ω` of `Y` over `E` of degree `q`, `Σ b_i λ_h(u_i^* ω) = 0`, read over `k`. {lean New.Variety.HasAtlas} {lean New.Variety.HodgeH} {lean New.Variety.hodgeTateMap}
- The conclusion: `Σ b_i [u_i]` is null in weight `h` for tangent polynomials of rank `n`. {lean New.Variety.IsNullFamily}
- Null in weight `h`: for every `c : W → Y`, let `S` be the set of pairs `(i, y)` with `b_i ≠ 0`, `y` a `k`-point of `W` and `c(y) = u_i(y)`; if each pair has a tangent polynomial `P` of rank `n` with `P(1) ≠ 0`, then `S` is finite and the sum over `S` of `b_i · (coefficient of degree h of P) / P(1)` is zero. {lean New.Variety.IsNullFamily}
- Tangent polynomials: `P` is one for `c`, `u` at `y` if, on a tangent space `T` of dimension `n` at `y` on which `c` is injective, some `J` has `du = dc ∘ J` and `P(s) = P(0) det(1 − s J)` for every `s ∈ k`. {lean New.Variety.IsTangentPoly}
- The diagonal class: if `Y` has an atlas of dimension `n`, some class `δ` of degree `n` on `Y × Y` pulls back along `w ↦ (u(σ_s w), c w)`, for `s` in a field over `E`, to `Σ m_w · [w]` (next line). {lean New.Variety.exists_diagonal_local_terms} {lean New.Variety.scaledGraph}
- Its terms: for every separated `W` whose field points lie in charts of dimension `n`; the sum runs over a finite set of reduced coincidences `w` of `u` and `c`, `[w]` is the point class of `w`, `m_w` is the Jacobian ratio `det((s du − dc)(du − dc)⁻¹)` at `w`, and `σ_s` multiplies the nilpotent part of a square-zero extension by `s`. {lean New.Variety.exists_diagonal_local_terms} {lean New.Variety.pointClass}
- Point classes independent: for `W` with a projective embedding and an atlas of dimension `n` over `k`, the Hodge–Tate map `λ_n` sends the distinct point classes of `k`-points to linearly independent elements. {lean New.Variety.linearIndepOn_hodgeTateMap_pointClass}
- A form equal to one: for a linearly independent family, some linear form takes the value `1` on each member. {lean Module.exists_dual_forall_apply_eq_one}
- A coefficient form: for an infinite field `k` and `h`, some linear form `L` on functions `k → k` sends `s ↦ Q(s) · α` to the coefficient of `X^h` in `Q`, times `α`, for every polynomial `Q` and `α ∈ k`. {lean Polynomial.exists_dual_eval_mul_eq_coeff_mul}
- Jacobian ratio from a tangent polynomial: if every field point of `W` lies in a chart of dimension `n`, `P` is a tangent polynomial of `c`, `u` at `w` and `P(1) ≠ 0`, then the Jacobian ratio at `w` with parameter `s` is `P(s) / P(1)`, for every `s`. {lean New.Variety.IsTangentPoly.hasJacobianRatio_eval_div}
- Reduced coincidences: under the same hypotheses, every `k[ε]`-point of `W` above `w` where `u` and `c` agree is constant. {lean New.Variety.IsTangentPoly.constIfCoincident}
- A finite coincidence set: if `Y` is separated, every `k[ε]`-valued coincidence of `u` and `c` is constant and finitely many charts contain the field-valued coincidences, then the coincidences form a finite set of reduced `k`-points. {lean New.Variety.exists_isCoincidenceSet}
- The vanishing sum: under the hypotheses on `Y` and the `b_i`, for every `c`, every linear form `φ` on the target of `λ_n` on `W`, every coefficient form `L` and every class `z` of degree `n` on `Y × Y`, `Σ_i b_i · L(s ↦ φ(λ_n(z pulled back along w ↦ (u_i(σ_s w), c w)))) = 0`. {lean New.Variety.sum_mul_hodgeTateMap_scaledGraph_eq_zero}

## Proof
1. Fix `c`, the set `S` of coincidences, and tangent polynomials `P` with `P(1) ≠ 0` on `S`. {lean lines 236-237}
2. Take the diagonal class `δ` of `Y`, a linear form `φ` equal to `1` on the images under `λ_n` of the point classes of `W`, and the coefficient form `L` for `h`. {lean lines 239-247}
3. At each pair of `S` the Jacobian ratio with parameter `s` is `P(s) / P(1)`, and the `k[ε]`-coincidences above it are constant. {lean lines 253-261}
4. So for each `i` the coincidences of `c` and `u_i` form a finite set `Z_i` of reduced `k`-points, and `S` is the union of the `Z_i`. {lean lines 262-282}
5. Pulled back along `w ↦ (u_i(σ_s w), c w)`, `δ` becomes `Σ_{w ∈ Z_i} (P(s) / P(1)) · [w]`. {lean lines 283-286}
6. By the vanishing sum, `Σ_i b_i · L(s ↦ φ(λ_n(that pull-back))) = 0`. {lean lines 287-289}
7. `S` is finite, and by step 5, `φ = 1` on point classes and `L` reading the coefficient of `s^h`, the `i`-th term is `Σ_{w ∈ Z_i} b_i · (coefficient of degree h of P) / P(1)`; so the sum over `S` is zero. {lean lines 290-294}

## About this proof
This is half of the holomorphic Lefschetz (Woods Hole) formula of Atiyah and Bott, for `h`-forms and correspondences: no trace is computed, only a vanishing. If a combination `Σ b_i u_i^*` kills the Hodge classes of degree at most `n` under the Hodge–Tate map `λ_h`, then the local terms of weight `h` at the coincidences of any `c` with the `u_i` add up to zero. The proof pulls back the class of the diagonal along the graph of `c` and of `u_i` scaled by `s`, where it becomes a sum of point classes weighted by the ratios `P(s) / P(1)`. A linear form equal to `1` on point classes and a linear form reading off the coefficient of `s^h` turn that into the sum of local terms. The vanishing comes from the Künneth decomposition of the diagonal and the hypothesis on the `b_i`, in the vanishing sum.

## Not opened
- The proofs of the diagonal class, of the independence of point classes, of the vanishing sum and of the coincidence lemmas.
- The definitions of Hodge cohomology, the Hodge–Tate map, atlases, point classes and the Jacobian ratio, beyond the words above.
