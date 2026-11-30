## What this proof uses
- Standing assumptions: data `D`; a prime `ℓ`; a descent pair `O` of rank `#r` and rank difference `t′`; a twist `ϑ`, with `ψ` the avatar of `ϑ⁻¹`; types `c`; systems `sys x` for `x` in a finite `Y`, `ρ_x` the normalised representation of `sys x`; a set `𝓧` of systems, `x₀` with `sys x₀ ∈ 𝓧`; bounds `ram`, `sel`; numbers `ν`, `h`; `#GL(rt)` the chosen group order.
- The chosen group order: `#GL(rt)` is the order of `∏ GL_{rt}(𝔽_w)` over the residue fields at the chosen places `w`, with `rt = 5r_D²`, `r_D` the rank of the data. {lean New.Data.chosenGroupOrder}
- The hypotheses on the setting: `c` is in lift setting for `O` and `ϑ`; `ϑ` is auxiliary for the bad places with ramification at most `ram`; and `h` is at most the `ℓ`-adic valuation of `#GL(rt)`.
- The hypotheses on the places: the places `w_j` (`j` in a finite ordered set `J`), with tame generators and Frobenius elements, form a triangle at level `ν` (for an element `g₀` and exponents `0 < e < t′`) with bounds `D.halfGap · h` and `D.halfGap^22 · h`.
- The hypotheses on the representations: each `ρ_x` is of the type made from `c` together with `t′` eigenvalues `1`, with weights `wt` and of level the places of `ϑ`, the `w_j` and their conjugates; and `(ρ_x(g) − ψ(g))(ρ_x(g) − 1) = 0` for `g` in the inertia above the places of `ϑ` and their conjugates.
- The hypotheses on the lifts: every system of `𝓧` lifts a row with a twisted lattice (next line), with Selmer length at most the finite `sel` at `sys x₀`.
- The hypothesis on the trace ideal: for an algebra `S` of families of polynomials, `𝒥` is an `S`-module holding `ℓ^ν` times all traces of the `ρ_x` (the same `ν`), and the traces of the relations, with polynomials `e_j`, `e_j(1) = 1`, that tie each tame generator to its Frobenius element.
- Lifts with a twisted lattice: the system lifts a row `R` (a representation like a main summand): its trace is that of the twist of `R` by `ψ` plus the powers `e < t′` of the inverse cyclotomic character; the twist has a lattice on which some Galois element acts by a scalar, and, at `sys x₀`, a Selmer group with divisible coefficients of length at most `sel`. {lean New.Selmer.IsLiftWithTwistedLattice}
- The eigenvalue bound: `sel + 2t′ ram + #r loc_ℓ + e_ℓ`, with `loc_ℓ` the local defect bound and `e_ℓ` the error term. {lean New.Selmer.liftValuationBound}
- The valuation: `v_ℓ(a) = −log_ℓ |a|` in `[0, ∞]`, normalised by `v_ℓ(ℓ) = 1`: `∞` at `0`, and `0` when `|a| ≥ 1`. {lean New.ellVal}
- Ribet's element: under these hypotheses, the families `x ↦ det(1 − ρ_x(g))` lie in `S` and vanish at every `x` with `sys x ∈ 𝓧`; one `f ∈ S`, polynomials in variables `X_j`, multiplies each of them into `𝒥`, has at such `x` no monomial properly dividing `∏ X_j`, and has at `x₀` a coefficient `c₀` of `∏ X_j` with `v_ℓ(c₀) + 2 v_ℓ(#GL(rt)) ≤` the eigenvalue bound. {lean New.Selmer.ribet_columns}
- Valuations of products: `v_ℓ(a b) ≤ v_ℓ(a) + v_ℓ(b)`. {lean New.ellVal_mul_le}
- Valuations of powers: `v_ℓ(a^k) = k · v_ℓ(a)` for a natural number `k`. {lean New.ellVal_pow}
- Valuations of whole numbers: for a nonzero natural number `n`, `v_ℓ(n)` is the `ℓ`-adic valuation of `n`. {lean New.ellVal_natCast}

## Proof
1. For each index whose system lies in `𝓧`, choose the row it lifts, with its lift trace, its twisted lattice and, at `x₀`, its Selmer bound. {lean lines 507-508}
2. Ribet's element, applied to these rows, gives the family `f` and its coefficient `c₀` at `x₀` with `v_ℓ(c₀) + 2 v_ℓ(#GL(rt)) ≤` the eigenvalue bound. {lean lines 509-512}
3. Then `v_ℓ((#GL(rt))² c₀) ≤ v_ℓ((#GL(rt))²) + v_ℓ(c₀) = v_ℓ(c₀) + 2 v_ℓ(#GL(rt))`, which is at most the eigenvalue bound. {lean lines 513-517}

## About this proof
This is a common Ribet element at a base system (7.3.403), in the form the operator at a base system (7.3.404) uses: one family of polynomials that multiplies every family `x ↦ det(1 − ρ_x(g))` into the trace ideal, has no monomial below `∏ X_j` on the lifted systems, and whose coefficient at `x₀`, times `(#GL(rt))²`, has `ℓ`-adic valuation at most `sel + 2t′ ram + #r loc_ℓ + e_ℓ`. The first three properties, and the bound `v_ℓ(c₀) + 2 v_ℓ(#GL(rt)) ≤ sel + 2t′ ram + #r loc_ℓ + e_ℓ`, are Ribet's element (7.3.387), where the Selmer length, the ramification, the local defect and the error term enter the bound; this proof only restates that bound as one on `(#GL(rt))² c₀`, by `v_ℓ((#GL(rt))² c₀) ≤ v_ℓ((#GL(rt))²) + v_ℓ(c₀)` and `v_ℓ((#GL(rt))²) = 2 v_ℓ(#GL(rt))`. The factor `(#GL(rt))²` matches the operator at a base system, whose integrality multiplies its diagonal operator by `#GL(rt)` twice.

## Not opened
- The proof of Ribet's element (7.3.387).
- The definitions of the triangle of places, the trace ideal, the common Ribet element and the type of a representation.
