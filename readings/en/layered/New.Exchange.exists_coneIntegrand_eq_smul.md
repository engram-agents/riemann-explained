## What this proof uses
- Standing assumptions: a CM field `E` with Weil data; hermitian spaces `W`, `V`, `W′`, `V′` over `E` indexed by `n`, `r`, `n′`, `r′`; adapted splittings `A` of `W′ = W ⊕ H` and `X` of `V′ = V ⊕ H`, with `H` a hyperbolic plane; `|n|` even; weights `μ` at the infinite places, and `γ = |n|/2 − μ`. {lean New.Exchange.exists_coneIntegrand_eq_smul} {lean New.Exchange.targetWeight}
- The cone point (5.3.79): for `k` in the maximal compact subgroup of `U(V′)` (its infinite part, 5.3.78) and an archimedean idele `α`, `ξ(k, α)` is the vector `k⁻¹ u_B α` at the infinite places, where `u_B` spans the isotropic line `B` of `X`. {lean New.Exchange.conePoint} {lean New.Exchange.maxCompactInf}
- The cone integrand of `v′` with exponent `z`: the line term at `α` of `k v′`, of weight `γ + 1`, times `∏_w (α_w/|α_w|)^(2μ_w)` and `|α|^z`, `|α|` the norm of the idele that is `α` at the infinite places and `1` elsewhere. {lean New.Exchange.coneIntegrand} {lean New.Exchange.lineTermReal} {lean New.Exchange.realIdele} {lean New.ideleAbs}
- Positive Mellin transform: `ρ` of `(k, α)` has one if, for every real `z`, `ρ(k, α) |α|^z` is integrable with positive integral. Multiplying `ρ` by `|α|^(m/2)` keeps this (5.3.87). {lean New.Exchange.HasPosMellinTransform} {lean New.Exchange.HasPosMellinTransform.mul_sqrt_pow}
- Bump and carry (5.3.89): there are a smooth compactly supported `φ` and a smooth family `c(ξ)` of real points of `U(V′)` such that `φ(ξ(k, α))` has a positive Mellin transform and, at `ξ = ξ(k, α)` with `φ(ξ) ≠ 0`, `k c(ξ)` multiplies `u_B` by `α_w` at each `w`. {lean New.Exchange.exists_hasPosMellinTransform_mulVec_eq_smul}
- Prescribed slices (5.3.90): for such `φ`, `c` and a Schwartz vector `v_B` for `(W, V′)`, some Schwartz vector `v′` for `(W′, V′)` has slice `φ(ξ) c(ξ) v_B` at every `ξ`, `c(ξ)` acting with weight `γ`. {lean New.Exchange.exists_slice_eq_smul_realPairWeil} {lean New.PairFock} {lean New.realPairWeil}
- Zero term: each Schwartz vector for `(W, V)` is the zero term along `Hom(W, B)` of a Schwartz vector for `(W, V′)`. The line term at `α` is the zero term of the slice along `A` at `α u_B`. {lean New.Exchange.exists_realTargetZeroTerm_eq} {lean New.Exchange.lineTermReal_true_eq_realTargetZeroTerm} {lean New.Exchange.realTargetZeroTerm}
- Slices: for a real point `g` of `U(V′)`, the slice at `ζ` of `g v′` with weight `γ + 1` is `g`, with weight `γ`, acting on the slice of `v′` at `g⁻¹ ζ`; and the slice at `k⁻¹ α u_B` is the slice at `ξ(k, α)` (5.3.84). {lean New.Exchange.realSlice_realPairWeil} {lean New.Exchange.realSlice_eq_slice_conePoint} {lean New.rep_apply_apply}
- Levi action: with `|n|` even, if a real point `g` of `U(V′)` multiplies `u_B` by `α_w` at each `w`, some real point `h` of `U(V)` has, for every vector: the zero term of `g` acting is `∏_w (α_w/|α_w|)^(−2μ_w) |α|^(|n|/2)` times `h` acting on the zero term, both with weight `γ`. {lean New.Exchange.exists_realTargetZeroTerm_realPairWeil} {lean New.piUnits_val_apply_ne_zero} {lean New.GInf}

## Proof
1. Take `φ` and `c` from 5.3.89 and put `ρ(k, α) = φ(ξ(k, α)) |α|^(|n|/2)`, which has a positive Mellin transform by 5.3.87. {lean lines 339-343}
2. For a Schwartz vector `v`, write `v` as the zero term of some `v_B`, take `v′` with slices `φ(ξ) c(ξ) v_B` (5.3.90), and fix `z`, `k` and `α`. {lean lines 344-346}
3. With `ξ = ξ(k, α)`, the line term at `α` of `k v′` is the zero term of its slice at `α u_B`, the slice of `v′` at `ξ` moved by `k`: `φ(ξ)` times the zero term of `k c(ξ) v_B`. {lean lines 347-359}
4. So the cone integrand is `∏_w (α_w/|α_w|)^(2μ_w) |α|^z φ(ξ)` times the zero term of `k c(ξ) v_B`; if `φ(ξ) = 0`, both sides vanish and `h = 1` serves. {lean lines 360-362}
5. Otherwise `k c(ξ)` multiplies `u_B` by `α` (5.3.89), so by the Levi action, under the zero term it acts as some `h`, times `∏_w (α_w/|α_w|)^(−2μ_w) |α|^(|n|/2)`. {lean lines 363-369}
6. The two phases cancel, leaving `φ(ξ) |α|^(|n|/2) |α|^z = ρ(k, α) |α|^z` times `h` acting on `v`. {lean lines 370-376}

## About this proof
This makes the cone integrand of `v′` a multiple of a translate of `v`. The vector `v′` is built from its slices: a bump `φ` times a carried copy `c(ξ) v_B` of a lift `v_B` of `v`. The line term at `α` reads off the slice at the cone point `ξ`, and the carry was chosen so that `k c(ξ)` scales the line `B` by `α`; through the zero term such a point acts as a point `h` of `U(V)`, up to a phase and the power `|α|^(|n|/2)`. The phase cancels the one in the cone integrand, and the power goes into `ρ`, which depends neither on `v` nor on `z`. Its user 5.3.93 integrates this over the cone to get the theta integral of `v` times a Mellin transform of `ρ`.

## Not opened
- The proofs of 5.3.84, 5.3.87, 5.3.89, 5.3.90 and of the zero-term and Levi lemmas.
- The definitions of the line term, the zero term, slices and the mixed model, Schwartz vectors and the Weil representation, beyond the words above.
