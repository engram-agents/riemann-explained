## What this proof uses
- Changing the directions: matrices `g τ h` give new directions whose pairings `∑ β_a^{p^e} β'_a` with directions at the partner `−p^e τ` are divisible by `π_p` for `e ∈ S`, exempt pairs aside. Their determinants have total valuation at most `v(π_p)` times the sum `D` of the deduction terms. {lean New.exists_newDirection_dvd}
- The chain rule in norms: after the substitution, the jet along the product of column determinants is `|ϖ|^B p^{−m} ∏ |det g τ h|^{κ τ h}` times the jet of `F` along the product of minors. {lean New.norm_jet_columnDetProd_subst}
- Divisible couplings: if `π` divides the pairings of the new directions outside the exempt pairs, and a charge is positive in each exempt pair, `π` divides each coupling `Γ_e` after the substitution. {lean New.dvd_subst_coupling_directionSubst_of_charges}
- The normal form gives integrality: if `F(ϖ z) = W exp(c_ϖ ∑ λ Γ_e^{p^j})`, `‖c_ϖ π‖ ≤ p^{−1/(p−1)}`, and `π` divides each `Γ_e(Z)` with `e ≤ log_p B`, then `F(ϖ Z)` is integral up to degree `B`. {lean New.HasNormalForm.norm_coeff_subst_le_one}
- The size of `c_ϖ π_p`: for non-split `p` and `v(ϖ) = ρ_p`, the number `ϖ^{p+1} π_p / p` has valuation `1/(p−1)`. {lean New.Parameters.norm_pow_succ_div_mul_piPrimeInt}
- Legendre's bound: if `G` is integral in degree `l` and `Q` is homogeneous integral of degree `l`, then `(Q(∂)G)(0)` has valuation at least `l/(p−1) − #σ (1 + ⌊log_p l⌋)`. {lean New.norm_jet_le_of_isHomogeneous}

## Proof
1. Let `S` be the `e ∈ I_p°` with `e ≤ ⌊log_p B⌋`, and `D` the sum of the deduction terms over `S` and the places. Change the directions so that pairings with partners are divisible by `π_p`, at a determinant cost of valuation at most `v(π_p) D`. {lean lines 605-610}
2. Substitute `ϖ` times the charged new directions into `F` to get `G`. By the chain rule the jet of `G` along the column determinants is `c` times the jet of `F` along `P_y`, with `c = |ϖ|^B p^{−m} ∏ |det g|^κ`. {lean lines 611-617} {ai}
   The substitution turns a statement about minors of `z y` into one about a single polynomial, the product of the column determinants, of degree `B`, the number of boxes. Each box pays `ϖ` and its charge, each column the determinant of its change of directions.
3. `G` is integral in degree `B`: after the substitution `π_p` divides every coupling `Γ_e` with `e ∈ S`, and `c_ϖ π_p` has valuation `1/(p−1)`, so the normal form applies. {lean lines 618-622} {ai}
   The normal form puts the whole obstruction to integrality into an exponential of `c_ϖ` times powers of couplings. One factor `π_p` in each coupling brings the argument to valuation `1/(p−1)`, the radius of convergence of the `p`-adic exponential, and the exponential becomes integral. The exponents `e` that occur are those of `I_p°`, the odd ones when `p` is inert.
4. Legendre's bound for this homogeneous polynomial of degree `B`: the jet of `G` has valuation at least `B/(p−1)`, less `f N³ (1 + ⌊log_p B⌋)`. {lean lines 623-629}
5. Divide by `c`, of valuation at most `ρ_p B + m + v(π_p) D`: the jet of `F` along `P_y`, plus `m`, has valuation at least `γ_p B − v(π_p) D` less the error, where `γ_p = 1/(p−1) − ρ_p`. {lean lines 630-643}

## About this proof
This is the engine of the count in the part 'Derivatives that count primes'. A jet of order `B` of an integral series gains `B/(p−1)` from the factorials (Legendre); the theta series here is not integral, but at a non-split prime it has a normal form whose only non-integral part is an exponential of couplings between a place `τ` and its partners `−p^e τ`. Making those couplings divisible by `π_p` costs a change of directions, and what survives is a gain of `γ_p = 1/(p−1) − ρ_p` per box (for inert `p`, `ρ_p = 1/(p²−1)` and `γ_p = p/(p²−1)`), less `v(π_p)` times the deduction terms for the partner pairs. One- and two-variable divisibility at an inert prime of an imaginary quadratic field is classical (the file cites Katz, Chellali, Fujiwara, Bannai–Kobayashi–Yasuda); here it is done in many variables along products of minors, with charges that pay for removed columns. The deduction terms are sums of minima, `min(t/p^e, r′ + t′) + r/p^e + min(B/p^e, B′)` in units of `v(π_p)`; the gain less them is the predicted divisibility (a separate lemma states this), a sum of positive parts `(a_τ/p^e − a_τ′ − a′_τ′)₊ + ⋯`, which has the shape of the local prime sums `(y/ν − κ(−νσ))₊` at `ν = p^e`. The comparison with the prime sums is made elsewhere and is not opened here.

## Not opened
- The existence of the new directions with that determinant cost, by null frames.
- Why the theta series has the normal form: the formal group and the exponential factor.
- The chain-rule computation, and Legendre's formula for `v(m!)`.
- How the predicted divisibility becomes the prime sum at the a-places.
