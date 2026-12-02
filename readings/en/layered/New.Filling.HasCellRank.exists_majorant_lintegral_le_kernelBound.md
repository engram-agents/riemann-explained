## What this proof uses
- Standing assumptions: a CM field `E`; admissible filling data `S` of shape `𝔰`, with `ϱ` hyperbolic planes, level `M`, size parameter `b`, `n = 𝔰.n` and `k` the rank of `X₀`; a rank `j ≤ ϱ + 1`, an element `γ` and `i = min ϱ j`. {lean New.Filling.HasCellRank.exists_majorant_lintegral_le_kernelBound}
- The hypotheses: `γ` has cell rank `j`, `y` is boxed, `v` is an infinite place, and `h₀` has the real frame Gram matrix of `γ_v`, the image of `γ` at `v` in the unit frame, and a norm-one pair from `j`. {lean New.Filling.HasCellRank} {lean New.Filling.ratToInf} {lean New.realFrameGram}
- The scaling (4.5.440): `Σ_v` is the diagonal `i × i` matrix with entries `M / basisScale_v(e_l)`, `l = 1, …, i`, at the first `i` isotropic vectors `e₁, …, e_i`; its entries are nonzero. {lean New.Filling.shiftScaling} {lean New.Filling.basisScale}
- The kernel bound (4.5.442): `kernelBound(v)` is `|det Σ_v|^(−2k)` times the bound of one real place below, with `ρ` the frame box radius of `S` and `ξ = b^(6n + 2)`. {lean New.Filling.kernelBound} {lean New.Filling.frameBoxRadius}
- The conclusion (4.5.453): some measurable `φ` on `i`-tuples `A` of complex vectors of `X₀` has `∫ φ ≤ kernelBound(v)`, and `φ(A)` bounds the volume ratio of `h` at `y_v` to the power `−(k + i)` for each `h` near `h₀` at `A` (next line). {lean New.Filling.HasCellRank.exists_majorant_lintegral_le_kernelBound} {lean New.volumeRatio}
- Near `h₀` at `A`: `h` has the real frame Gram matrix of `γ_v` and a norm-one pair from `j`, and its `X₀` part is that of `h₀` plus `((Σ_v)ᴴ A)ᴴ` times the first `i` isotropic rows of that matrix. {lean New.Filling.isotropicRows}
- Boxed points (4.5.45, 4.5.37): a boxed `y` lies in the frame box of radius `ρ` and in the cut `besselLength(y_v) ≤ b^(6n + 2)` at every place `v`. {lean New.Filling.mem_frameBox_of_mem_boxedPoints} {lean New.Filling.inCut_of_mem_boxedPoints} {lean New.frameBox} {lean New.InCut}
- Filling data have `1000 (2ϱ + 2)^9 ≤ k`. {lean New.Filling}
- The subframe block (4.5.449): if `γ` has cell rank `j`, the block `δ_v` of the subframe `e₁, …, e_i, z` in the real frame Gram matrix of `γ_v` has nonzero determinant at every place. {lean New.Filling.HasCellRank.det_subframeBlock_ne_zero} {lean New.RealPlace.subframeBlock}
- One real place (4.5.199): for `y` in the frame box of radius `ρ` with `besselLength(y) ≤ ξ`, `k ≥ 7`, `j ≤ ϱ + 1`, and `h₀` with a norm-one pair from `j`, Gram matrix `Z` and `det δ ≠ 0`, `δ` the block of `Z`, some measurable `φ₀` on `i`-tuples `B` has the integral bound below. {lean New.RealPlace.exists_majorant_volumeRatio_inv_pow}
- In 4.5.199, `∫ φ₀ ≤ (2ρ²)^((i + 1) i) (2^(i + 1) ξ^(2(j − i)))^k / |det δ|^(k + i)`, and `φ₀(B)` bounds the ratio of `h` at `y` to the power `−(k + i)` for every `h` with Gram matrix `Z`, a norm-one pair from `j`, and subframe `X₀` part that of `h₀` plus `Bᴴ` times the first `i` rows of `δ`. {lean New.RealPlace.exists_majorant_volumeRatio_inv_pow}
- Change of variables: for an invertible `Q` and a measurable `ψ`, the substitution `A ↦ QA + c` multiplies `∫ ψ` by `|det Q|^(−2m)`, `m` the number of coordinates of each complex vector. {lean New.lintegral_comp_mul_add}
- Selecting columns: multiplying a matrix on the right by the inclusion matrix of an index map selects those columns. {lean New.mul_inclMatrix}

## Proof
1. `y_v` lies in the frame box of radius `ρ`. {lean lines 546-546}
2. `y_v` lies in the cut: `besselLength(y_v) ≤ b^(6n + 2)`. {lean lines 547-547}
3. `k ≥ 7`, since `k ≥ 1000 (2ϱ + 2)^9 ≥ 2^9`. {lean lines 548-550}
4. The subframe block `δ_v` of `γ_v` has nonzero determinant, by cell rank `j`. {lean lines 551-552}
5. One real place, at `y_v` with this `ρ` and `ξ`, gives `φ₀` with its integral bound and its majorant property. {lean lines 553-554}
6. Take `φ(A) = φ₀((Σ_v)ᴴ A)`, the kernel in the parameters of the shift. {lean lines 555-558}
7. `φ` is measurable, as `A ↦ (Σ_v)ᴴ A` is continuous. {lean lines 559-561}
8. `det (Σ_v)ᴴ ≠ 0`, and `X₀` has `k` coordinates, so the change of variables gives `∫ φ = |det Σ_v|^(−2k) ∫ φ₀ ≤ kernelBound(v)`. {lean lines 562-567}
9. For `h` near `h₀` at `A`, on the subframe columns its `X₀` part is that of `h₀` plus `((Σ_v)ᴴ A)ᴴ` times the first `i` rows of `δ_v`, so `φ₀((Σ_v)ᴴ A) = φ(A)` bounds its ratio. {lean lines 568-572}

## About this proof
The analytic work is in one real place (4.5.199), which builds a majorant `φ₀` for the ratio power in the variable `B` that moves the subframe's `X₀` part. This proof only feeds it and changes variables. Boxedness gives the radius `ρ` and the cut `ξ`; cell rank gives the nonzero block. 4.5.454 takes `A` to be a lattice point plus its shift parameter, in the rational frame, while 4.5.199 uses `B = (Σ_v)ᴴ A` in the unit frame at `v`. So `φ = φ₀ ∘ (Σ_v)ᴴ`, and its integral picks up the Jacobian `|det Σ_v|^(−2k)`: each of the `k` coordinates of a vector of `A` is complex, a real dimension `2`. That Jacobian is the first factor of `kernelBound(v)`. For example, if `i = 1` and `Σ_v = (c)`, then `∫ φ = |c|^(−2k) ∫ φ₀`. Its user is 4.5.454, which multiplies these kernels over the places.

## Not opened
- The proofs of one real place, of the subframe block, of the boxed-point bounds and of the change of variables.
- The definitions of filling data, the frame and its Gram matrix, norm-one pairs, cell rank, the volume ratio, the Bessel length and the frame box, beyond the words above.
