## What this proof uses
- Standing assumptions: a CM field `E` with Weil data; hermitian spaces `V` and `V′ = V ⊕ H`, `H` a hyperbolic plane, with frames indexed by `r` and `r′`, and the splitting `X` of `V′`. {lean New.Exchange.exists_integral_lineStabilizer} {lean New.Space.Splitting}
- The line of `X` and its stabiliser: `P` is the image in the adelic group `U(V′)` of the rational points of `U(V′)` that carry the isotropic line of `X` to itself; it is discrete, as the rational points are. {lean New.Exchange.lineStabilizer}
- The radical: the elements `X.radicalElement ζ y`, for an adelic column `ζ` indexed by `r` and an adele `y`, form a closed subgroup of `U(V′)`. {lean New.Exchange.radicalSubgroup} {lean New.Exchange.mem_radicalSubgroup_iff} {lean New.Exchange.radicalElement_mem_radicalSubgroup} {lean New.Exchange.isClosed_radicalSubgroup}
- The Levi points: for an idele `u` and `h ∈ U(V)`, `lineLevi(u, h)` is the Levi element of `X` that acts by `u⁻¹` on the line of `X` and by `h` on `V`; it is a continuous homomorphism in `(u, h)`. {lean New.Exchange.lineLevi} {lean New.Exchange.continuous_lineLevi}
- Iwasawa decomposition: every `g ∈ U(V′)` is a radical element times `lineLevi(u, h)` times an element `q` of the maximal compact subgroup. {lean New.Exchange.exists_eq_radicalElement_mul_lineLevi_mul}
- Levi and radical: `lineLevi(u, h)` lies in the radical only for `(u, h) = 1`, and conjugation by it multiplies Haar integrals over the radical, of measurable nonnegative functions, by `|u|^(|r| + 1)`, `|u| > 0` the module of `u`. {lean New.Exchange.eq_one_of_levi_mem_radical} {lean New.Exchange.lintegral_radicalHaar_conj_lineLevi} {lean New.ideleAbs_pos}
- Rational points: for a principal idele `u` and a rational point `h` of `U(V)`, `lineLevi(u, h)` lies in `P`, and every element of `P` is moved into the radical by some such `lineLevi(u, h)` on the right; these pairs form a countable set. {lean New.Exchange.lineLevi_mem_lineStabilizer} {lean New.Exchange.exists_radicalElement_eq_mul_lineLevi}
- Levi unfolding: the Haar integral over ideles times `U(V)` of a measurable nonnegative function is the integral, over idele classes times `[U(V)]`, of the sum over principal ideles and rational points of `U(V)` of the translates. {lean New.Exchange.lintegral_levi_unfold}
- Cocompactness: the radical is compact modulo its intersection with `P`. {lean New.Exchange.isCocompact_lineStabilizer_subgroupOf}
- Iwasawa unfolding, the groups: unimodular groups `G` and `ℳ` and a continuous homomorphism `i : ℳ → G` with `G = 𝒩 · i(ℳ) · K`, `𝒩` closed and `K` compact; conjugation by `i(m)` scales integrals over `𝒩` by a continuous `w(m) > 0`, and `i(m) ∈ 𝒩` only for `m = 1`. {lean New.integral_quotMeasure_iwasawa}
- Iwasawa unfolding, the lattice: a discrete subgroup `Γ` contains each `i(δ(ℓ))`, meets `𝒩` cocompactly and lies in the union of the `𝒩 i(δ(ℓ))⁻¹`, and `δ` is injective on a countable set. {lean New.integral_quotMeasure_iwasawa}
- Iwasawa unfolding, the conclusion: then some `c ≠ 0` works for every measurable `Ψ` left invariant under `𝒩` and `Γ`: if `w(m) Ψ(i(m) k)` is integrable for `α` times Haar measure on `K`, `α` the measure on `ℳ` from which `ℳ`'s Haar measure unfolds along `δ`, then `Ψ` is integrable over `Γ \ G` with integral `c` times that integral. {lean New.integral_quotMeasure_iwasawa}

## Proof
1. Take for `δ` the inclusion of principal ideles times rational points into ideles times `U(V)`; the Iwasawa decomposition gives `U(V′) = radical · Levi · maximal compact`. {lean lines 532-540}
2. Every element of `P` is moved into the radical by the Levi point of some principal idele and rational point. {lean lines 541-544}
3. Iwasawa unfolding, with `i` the Levi points, `𝒩` the radical, `K` the maximal compact subgroup, `α` the product of the quotient measures on idele classes and `[U(V)]`, `w(u, h) = |u|^(|r| + 1)`, `Γ = P` and the facts above, gives `c ≠ 0`. {lean lines 545-553}
4. For a given `Ψ`, invariance under the radical is its invariance under each `X.radicalElement ζ y`, since these make up the radical; invariance under `P` is assumed. {lean lines 554-556}

## About this proof
This writes the integral over `P \ U(V′)` of a function invariant on the left under the radical and under `P` in Iwasawa coordinates `(u, h, q)`: it is `c` times the integral of `|u|^(|r| + 1) Ψ(lineLevi(u, h) q)` over idele classes, `[U(V)]` and the maximal compact subgroup, when that integrand is integrable. The factor `|u|^(|r| + 1)` is the modulus of the Levi action on the radical. The proof only checks the hypotheses of the general Iwasawa unfolding for the radical, the Levi points and their rational points. The constant `c` is chosen before any function is. Its user is the unfolding of the constant term (`exists_unfold_constant_term`).

## Not opened
- The proofs of the facts on the radical, the Levi points and the rational points, and of the general Iwasawa unfolding.
