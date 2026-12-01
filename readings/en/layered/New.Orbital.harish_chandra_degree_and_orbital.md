## What this proof uses
- Standing assumptions: a nonempty finite index set of size `n`; signs `ε_i = ±1`, `p` of them `+1` and `q` of them `−1`, which give the group `U(diag ε)` = `U(p, q)`; an integer vector `l = 2λ`, a doubled Harish-Chandra parameter for `ε`. {lean New.HCParam} {lean New.USign}
- The hypothesis: `l` has gap `500 n³ + 10 n⁵`: the entries of `l` are distinct, each has the parity of `n − 1`, and `|λ_i − λ_j| ≥ 500 n³ + 10 n⁵` whenever `ε_i ≠ ε_j`. {lean New.HCParam.HasLargeGap} {lean New.HCParam.HasGap}
- The conclusion, part (a): the formal degree `deg_λ` equals `weylDimensionPoly l`, the product of `λ_i − λ_j` over the pairs with `λ_j < λ_i`, divided by `∏_{k < n} k!`. {lean New.Orbital.harish_chandra_degree_and_orbital} {lean New.weylDimensionPoly}
- The formal degree and the kernel: `deg_λ` is the reciprocal of the integral of `|c_λ|²` over `U(diag ε)`, for the compact dual measure, `c_λ` the discrete series coefficient; the kernel `Φ_λ` is `deg_λ` times the complex conjugate of `c_λ`. {lean New.HCParam.formalDegree} {lean New.HCParam.dsCoeff} {lean New.HCParam.dsKernel}
- The conclusion, part (b): for every `u ∈ (S¹)^n` with distinct entries, `(−1)^m Σ_σ ∫ Φ_λ(g⁻¹ diag(u ∘ σ) g) dg`, summed over all permutations `σ` of the indices and integrated over `g ∈ U(diag ε)`, equals `#{σ : ε ∘ σ = ε}` times the complex conjugate of `χ(diag(u))`. {lean New.Orbital.harish_chandra_degree_and_orbital} {lean New.diagTorus} {lean New.diagTorusK}
- The sign: `m = p q` is the number of pairs `(i, j)` of indices with `ε_i = 1` and `ε_j = −1`. {lean New.Orbital.oppositePairs}
- The character: `χ` is `kTypeChar` of the lowest type of the compact form of `l` (the same vector with all signs `+1`), a function on `U(n)`; it is the character of `U(n)` of highest weight `λ − ρ` (Weyl's character formula, as `λ − ρ` is dominant). {lean New.HCParam.kTypeChar} {lean New.HCParam.lowestKType} {lean New.HCParam.compactForm} {lean New.Orbital.weyl_character_kTypeChar}
- The half-sum: `ρ` is half the sum of the roots `e_i − e_j` with `λ_i > λ_j`, so dominance is for the order of `l`. {lean New.twoRho}
- Harish-Chandra's formal degree formula: under this gap, `deg_λ = weylDimensionPoly l`. {lean New.Orbital.formalDegree_eq_weylDimensionPoly}
- The stable orbital integrals: under this gap, for every `u` with distinct entries, the identity of part (b) holds. The integrals also converge absolutely, by a separate lemma under the same gap; the identity does not use it. {lean New.Orbital.neg_one_pow_mul_sum_integral_dsKernel} {lean New.Orbital.integrable_dsCoeff_conj}

## Proof
1. Part (a) is the formal degree formula, and part (b), for each `u` with distinct entries, is the formula for the stable orbital integrals, both at the gap `500 n³ + 10 n⁵`. {lean lines 590-590}

## About this proof
This states two results of Harish-Chandra together, for `U(p, q)`, for parameters `l = 2λ` of gap at least `500 n³ + 10 n⁵`, and for one explicit coefficient `c_λ`. Part (a) is the formal degree formula: the formal degree is Weyl's dimension polynomial at `λ`. Part (b) is the stable form of his formula for elliptic orbital integrals: at a torus point with distinct entries, the orbital integrals of `Φ_λ`, summed over all permutations of the point, give the conjugate of a character of `U(n)`, times a sign and the number of permutations that keep the signs `ε`. The proof only puts the two lemmas side by side. Its users are the construction of the Bessel systems (4.3.329) and the bound on the target dimension (4.1.44), which take (a), and `sum_prod_integral_dsKernel`, which takes (b).

## Not opened
- The proofs of the formal degree formula, of the formula for the stable orbital integrals and of their convergence.
- The definitions of `c_λ` (Flensted-Jensen's integral), of the Haar measure on `U(diag ε)` and of `kTypeChar`, beyond the words above.
