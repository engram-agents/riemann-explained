## What this proof uses
- Standing assumptions: data `D`; a prime `ℓ`; a descent pair `O` of rank `#r` and rank difference `t′`; a twist `ϑ`, with `ψ` the `ℓ`-adic avatar of `ϑ⁻¹`; types `c`; systems `sys x` for `x` in a finite `Y`, with `ρ_x` the normalised representation of `sys x`; a set `𝓧` of systems and `x₀` with `sys x₀ ∈ 𝓧`; bounds `ram`, `sel`; `N` the chosen group order.
- The hypotheses on the setting: `c` is in lift setting for `O` and `ϑ`; `ϑ` is auxiliary for the bad places with ramification at most `ram`; the places `w_j` (`j` in a finite ordered set `J`), with tame generators and Frobenius elements, form a triangle (for an element `g₀` and exponents `0 < e < t′`) with bounds `D.halfGap · h` and `D.halfGap^22 · h`, where `h ≤ v_ℓ(N)`.
- The hypotheses on the representations: each `ρ_x` is of the type made from `c` together with `t′` eigenvalues `1`, with weights `wt` and of level the places of `ϑ`, the `w_j` and their conjugates; and `(ρ_x(g) − ψ(g))(ρ_x(g) − 1) = 0` for `g` in the inertia above the places of `ϑ` and their conjugates.
- The hypotheses on the lifts: every system of `𝓧` lifts a row with a twisted lattice (next line), with Selmer length at most the finite `sel` at `sys x₀`; and `𝒥` is a trace ideal: it holds `ℓ^ν` times all traces of the `ρ_x`, and the traces of the relations, with polynomials `e_j` such that `e_j(1) = 1`, that tie each tame generator to its Frobenius element.
- Lifts with a twisted lattice: the system lifts a row `R` (a representation like a main summand): its trace is that of the twist of `R` by `ψ` plus the powers `e < t′` of the inverse cyclotomic character; the twist has a lattice on which some Galois element acts by a scalar, and, at `sys x₀`, a Selmer group with divisible coefficients of length at most `sel`. {lean New.Selmer.IsLiftWithTwistedLattice}
- The eigenvalue bound: `sel + 2t′ ram + #r loc_ℓ + e_ℓ`, with `loc_ℓ` the local defect bound and `e_ℓ` the error term. {lean New.Selmer.liftValuationBound}
- The valuation: `v_ℓ(a) = −log_ℓ |a|` in `[0, ∞]`, normalised by `v_ℓ(ℓ) = 1`: `∞` at `0`, and `0` when `|a| ≥ 1`. {lean New.ellVal}
- Ribet's element: under these hypotheses, the families `x ↦ det(1 − ρ_x(g))` lie in the algebra of the trace ideal and vanish on `𝓧`, and one family `f` of polynomials in variables `X_j` multiplies each of them into `𝒥`, has on `𝓧` no monomial properly dividing `∏ X_j`, and has at `x₀` a coefficient `c₀` of `∏ X_j` with `v_ℓ(c₀) + 2 v_ℓ(N) ≤` the eigenvalue bound. {lean New.Selmer.ribet_columns}
- Valuations of products: `v_ℓ(a b) ≤ v_ℓ(a) + v_ℓ(b)`. {lean New.ellVal_mul_le}
- Valuations of powers: `v_ℓ(a^k) = k · v_ℓ(a)`. {lean New.ellVal_pow}
- Valuations of whole numbers: for a nonzero natural number `n`, `v_ℓ(n)` is the `ℓ`-adic valuation of `n`. {lean New.ellVal_natCast}

## Proof
1. For each index whose system lies in `𝓧`, choose the row it lifts, with its lift trace, its twisted lattice and, at `x₀`, its Selmer bound. {lean lines 507-508}
2. Ribet's element, applied to these rows, gives the family `f` and its coefficient `c₀` at `x₀` with `v_ℓ(c₀) + 2 v_ℓ(N) ≤` the eigenvalue bound. {lean lines 509-512}
3. Then `v_ℓ(N² c₀) ≤ v_ℓ(N²) + v_ℓ(c₀) = v_ℓ(c₀) + 2 v_ℓ(N)`, which is at most the eigenvalue bound. {lean lines 513-517}

## About this proof
This is a common Ribet element at a base system, in the form the operator at a base system (7.3.404) uses: one family of polynomials that multiplies every family `x ↦ det(1 − ρ_x(g))` into the trace ideal, has no monomial below `∏ X_j` on the lifted systems, and whose coefficient at `x₀`, times `N²`, has `ℓ`-adic valuation at most `sel + 2t′ ram + #r loc_ℓ + e_ℓ`. All of that is Ribet's element (7.3.387), where the Selmer length, the ramification and the local defect enter the bound; this proof only reads off the rows of the lifted systems and moves the `2 v_ℓ(N)` from the left side of 7.3.387's inequality into the valuation of `N² c₀`. The factor `N²` matches the operator at a base system, whose integrality multiplies its diagonal operator by `N` twice.

## Not opened
- The proof of Ribet's element (7.3.387).
- The definitions of the triangle of places, the trace ideal, the common Ribet element and the type of a representation.
