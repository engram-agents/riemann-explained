## What this proof uses
- Standing assumptions: CM fields `E`, `E′` with compatible CM types and a step `E′/E` with a character `μ` of the finite ideles of `E` (`IsStep`); `σ ≠ 1` in `Gal(E′/E)`, `q = [E′ : E]`; `n × n` unitary matrices; a subgroup `K` of `G_f(E′)`, functions `f` on `G_f(E)` and `φ` on `G_f(E′)`, and a homomorphism `j` of rational points from `E` to `E′`. {lean New.exists_isMatchingRoots} {lean New.IsStep}
- Twisted norms: `Nm(k) = k σ(k) ⋯ σ^{q−1}(k)`, for `σ` acting entry by entry on `G_f(E′)` or by `ω` on rational points over `E′`. Base change maps `G_f(E)` to `G_f(E′)`. {lean New.twistedNorm} {lean New.galoisGf} {lean New.baseChangeGf}
- Matching pairs at level `K`: `φ(k⁻¹ b σ(k)) = φ(b)` for `k ∈ K`, and each `σ`-fixed characteristic polynomial `P` of a base change of a point where `f ≠ 0`, or of `Nm(b)` where `φ(b) ≠ 0`, has a root `z` in the sense of `IsNormRoot` (for the kernel of `μ` after the norm to `E`) with the property on the next line. {lean New.IsMatchingPair} {lean New.IsNormRoot} {lean New.kerCompNorm}
- Matching at a root: for every `ζ ∈ G_f(E′)` of characteristic polynomial `P` and every `w ∈ G_f(E′)` with `w z(ζ)ᴴ = z(ζ)`, `f(g) = φ(w)` whenever the base change of `g` is `ζ = Nm(w)`, and `w⁻¹ b ∈ K` whenever `Nm(b) = ζ` and `φ(b) ≠ 0`. {lean New.IsMatchingPair} {lean New.IsRootQuotient}
- The maps (`IsBaseChangeMaps`): `ι` includes rational into finite adelic points over `E′`, with `ι(ω δ) = σ(ι δ)`; `ι(j γ)` is the base change of `γ` read in `G_f(E)`; and `ω(j γ) = j γ`. {lean New.IsBaseChangeMaps}
- Matching roots, goodness (`IsMatchingRoots`): `Good` is a class of rational points over `E′` that holds at `j γ` when `f(s⁻¹ γ s) ≠ 0` for some `s ∈ G_f(E)`, and at `Nm(δ)` when `φ(s⁻¹ ι(δ) σ(s)) ≠ 0` for some `s ∈ G_f(E′)`. It passes from `ν` to `ν′ = g ν g⁻¹`, with `A(ν′) = g A(ν) g⁻¹` and `B(ν′) = ι(g) B(ν) ι(g)⁻¹`. {lean New.IsMatchingRoots}
- Matching roots, the rest: `φ` has the twisted `K`-invariance above, and for good `ν` and rational `δ` with `δ ω(ν) = ν δ`, `ι(Nm δ) = ι(ν) B(ν)⁻¹ ι(Nm(A(ν) δ)) B(ν)`. Also some `r` has `r⁻¹ ι(δ) = B(ν)⁻¹ ι(A(ν) δ) σ(B(ν))` and the conclusions of matching at a root for `ζ = y⁻¹ ι(ν) y` and `w = y⁻¹ r y`, for every `y ∈ G_f(E′)`. {lean New.IsMatchingRoots}
- Root quotients (`exists_isRootQuotient_of_isNormRoot`): for a class `C` of `σ`-fixed polynomials over `E′` with roots `z(P)`, there are rational `A(ν)` and adelic `B(ν)` for `ν` whose characteristic polynomial is in `C`, with `C`, `A` and `B` compatible with conjugation as in goodness. {lean New.exists_isRootQuotient_of_isNormRoot}
- Root quotients, the root: for such `ν` and `δ` with `δ ω(ν) = ν δ`, some `r ∈ G_f(E′)` has `z(ι ν)` invertible, `r z(ι ν)ᴴ = z(ι ν)` and `r⁻¹ ι(δ) = B(ν)⁻¹ ι(A(ν) δ) σ(B(ν))`, where `z` is the root of the characteristic polynomial of `ν`. {lean New.exists_isRootQuotient_of_isNormRoot}
- Characteristic polynomials: if `δ ω(ν) = ν δ` for rational `δ`, `ν` over `E′`, then `σ` fixes the characteristic polynomial of `ν`. {lean New.smul_charpoly_eq_of_semiconjBy}
- Norms of conjugates: `Nm(s⁻¹ ι(δ) σ(s)) = s⁻¹ ι(Nm δ) s` for `s ∈ G_f(E′)`, and `δ ω(Nm δ) = Nm(δ) δ` for rational `δ`. A homomorphism `h` with `h(τ δ) = σ(h δ)` has `h(Nm_τ δ) = Nm_σ(h δ)`. {lean New.IsBaseChangeMaps.twistedNorm_conj} {lean New.IsBaseChangeMaps.semiconjBy_twistedNorm} {lean New.map_twistedNorm}
- Root quotients and norms: let `z(γ)` be invertible with `w z(γ)ᴴ = z(γ)`, let `γ Nm(z)(γ)ᴴ = Nm(z)(γ)` for the polynomial `Nm(z) = z σ(z) ⋯ σ^{q−1}(z)`, and let `γ c = c σ(γ)`. Then `Nm(c) = γ Nm(w⁻¹ c)`. {lean New.IsRootQuotient.twistedNorm_eq_mul}
- Conjugate roots: if `γ c = c γ′` and `w z(γ′)ᴴ = z(γ′)`, then `c w c⁻¹` has the same relation for `γ` and `z`. {lean New.U.isRootQuotient_conj}

## Proof
1. Let `ι` be the inclusion and `ω` the action of `σ`, and split the matching pair into its twisted `K`-invariance and its roots. {lean lines 786-787}
2. Let `C(P)` say that `P` is `σ`-fixed and, over the finite adeles, the characteristic polynomial of a point in `Supp`: base changes of points where `f ≠ 0` and `Nm(b)` where `φ(b) ≠ 0`. {lean lines 788-800}
3. By characteristic polynomials, `C` holds for the polynomial of a rational `ν` with `δ ω(ν) = ν δ` and some `s⁻¹ ι(ν) s ∈ Supp`. {lean lines 801-803}
4. `C(P)` makes `P` `σ`-fixed over the finite adeles too, so matching pairs give each such `P` a root `z(P)`, with matching at a root. {lean lines 804-811}
5. Root quotients for `C` give `A` and `B`. Take `Good ν` to be `C` of the characteristic polynomial of `ν`; the twisted `K`-invariance and the compatibility with conjugation are those already in hand. {lean lines 812-820}
6. If `f(s⁻¹ γ s) ≠ 0`, the conjugate of `ι(j γ)` by the base change of `s` is a base change of a point where `f ≠ 0`; with `δ = 1` and `ω(j γ) = j γ`, step 3 makes `j γ` good. {lean lines 821-824}
7. If `φ(s⁻¹ ι(δ) σ(s)) ≠ 0`, the conjugate `s⁻¹ ι(Nm δ) s` is `Nm` of that point by norms of conjugates, and `δ ω(Nm δ) = Nm(δ) δ`, so step 3 makes `Nm(δ)` good. {lean lines 825-827}
8. The norm identity: take the root `r` at `ι(ν)` from root quotients; `ι(ν) Nm(z)(ι ν)ᴴ = Nm(z)(ι ν)` for the root `z` of `ν`'s polynomial, and `ι(ν) ι(δ) = ι(δ) σ(ι ν)` from `δ ω(ν) = ν δ`. {lean lines 828-837}
9. By `r⁻¹ ι(δ) = B(ν)⁻¹ ι(A(ν) δ) σ(B(ν))` and norms of conjugates at `B(ν)`, the identity becomes `Nm(ι δ) = ι(ν) Nm(r⁻¹ ι δ)`, which root quotients and norms give. {lean lines 838-839}
10. The values: the same `r` serves, and for each `y`, `y⁻¹ r y` satisfies `w z(ζ)ᴴ = z(ζ)` at `ζ = y⁻¹ ι(ν) y` by conjugate roots, and `ζ` has `ν`'s polynomial, so matching at a root applies. {lean lines 840-848}

## About this proof
This collects, for the twisted trace identity, everything a matching pair says about rational points over `E′`. The good points are those whose characteristic polynomial is one the matching condition speaks of: by construction a point where `f` or `φ` is nonzero has a good conjugate. On good points the roots `z(P)` that the matching pair gives become root quotients: a rational `A(ν)` and an adelic `B(ν)`, which carry the twisted norm and match the values of `f` and `φ`. The work is done in the root-quotient lemma; this proof checks that its output has each property the double counting in `twisted_trace_identity` uses.

## Not opened
- The proofs of the lemmas listed under Uses.
- The definitions of `IsNormRoot`, `IsStep` and the norm map, beyond the words above.
