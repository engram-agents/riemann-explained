## What this proof uses
- Standing assumptions: a CM field `E` and a hermitian space `V` over `E` indexed by a nonempty finite set `n`; a cusp kernel `k` of order `B` at the infinite places, with `B ≥ 13 |n|³`; test functions on the finite adelic unitary group, the locally constant functions with compact support. {lean New.Space.geometricSide_singleton_eq_zero} {lean New.TestFunction}
- Cusp kernels: `k` is a minimal idempotent at the infinite places such that `‖z‖^{B+1} k(z)` is integrable, `α ∗ k = k` for some continuous compactly supported `α`, and `‖z‖^B k(z)` is bounded, `‖z‖` the product of the operator norms. {lean New.IsCuspKernel}
- The part of the geometric side for a set `S` of polynomials: the integral over `[G]`, the adelic group modulo its rational points, of the sum, over the rational points `γ` with characteristic polynomial in `S`, of the values of `k ⊗ φ` at `h⁻¹ γ h`; it is linear in `φ`. {lean New.Space.geometricSide}
- The hypotheses: `w` is a split finite place and `w′` a finite place; `φ` is cuspidal at `w` (next line); at every `y` with `φ(y) ≠ 0`, the component at `w′` is integral, with `0` a simple root of its characteristic polynomial modulo `w′`; `R ∈ E[X]` is not irreducible. {lean New.HasSimpleZero}
- Cuspidal at `w`: for the unipotent radical `U` of each proper coordinate parabolic of `GL_n(F_w)`, `F_w` the residue field at `w`, for each `τ ∈ GL_n(F_w)`, each finite adelic `g` and any lift of the elements `u_Z τ` of `U τ` to `GL_n(O_w)`, the sum over the matrices `Z` of `φ(g · lift(u_Z τ))`, placed at `w`, is `0`. {lean New.IsCuspidalAt}
- The conclusion: the part of the geometric side for `{R}` vanishes at `φ`. {lean New.Space.geometricSide_singleton_eq_zero}
- Vanishing by support: for a finite place `v`, the part for `{R}` vanishes at every test function that is `0` at each finite adelic point whose component at `v` has as characteristic polynomial the image of `R` over `E_v`. {lean New.Space.geometricSide_singleton_eq_zero_of_forall}
- No proper powers: if an invertible matrix has entries in `O_v` and `0` is a simple root of its characteristic polynomial modulo `v`, that characteristic polynomial over `E_v` is no `j`-th power for `j > 1`. {lean New.HasSimpleZero.charpoly_ne_pow}
- Splitting: a monic polynomial over a field that is neither irreducible nor a proper power is a product `A C` of coprime non-units. {lean New.exists_isCoprime_mul_of_not_irreducible}
- Invariance: each part of the geometric side takes the same value at `φ` and at its conjugate `y ↦ φ(g⁻¹ y g)` by a finite adelic point `g`. {lean New.Space.geometricSide_translate} {lean New.TestFunction.translate}
- Coprime factors: let `A`, `C` be coprime non-units of `E_w[X]`, `w` split, and `I` a linear form on test functions, invariant under conjugation, that kills each test function vanishing where the characteristic polynomial at `w` is `A C`; then `I` kills every test function cuspidal at `w`. {lean New.eq_zero_of_coprime_factors}

## Proof
1. Suppose the part for `{R}` does not vanish at `φ`. By vanishing by support at `w′`, some `y` with `φ(y) ≠ 0` has at `w′` the image of `R` as characteristic polynomial, so `R` is monic, no proper power by the simple zero of `y`, and `R = A C` by splitting, `R` being reducible. {lean lines 233-245}
2. The part for `{A C}` is linear, invariant under conjugation, and kills test functions vanishing where the characteristic polynomial at `w` is `A C`. The images of `A`, `C` over `E_w` are coprime non-units, so coprime factors kills the cuspidal `φ`, a contradiction. {lean lines 246-254}

## About this proof
For test functions cuspidal at `w` with the simple-zero support condition at `w′`, each reducible characteristic polynomial contributes `0` to the geometric side of the trace formula. Were the part for a reducible `R` not `0` at such a `φ`, some point of the support of `φ` would have the image of `R` at `w′` as characteristic polynomial, so `R` is monic, and the simple zero of that point makes `R` no proper power, so `R` splits into coprime factors `A C`. The part of the geometric side for `R` is then a conjugation-invariant linear form that only sees the elements whose characteristic polynomial at `w` is `A C`, and such a form kills the cuspidal `φ`, a contradiction. Its user is the comparison of traces (`trace_comparison`).

## Not opened
- The proofs of vanishing by support, no proper powers, splitting, invariance and coprime factors.
- The definitions of cusp kernels, the geometric side, cuspidality at a place and the simple-zero condition, beyond the words above.
