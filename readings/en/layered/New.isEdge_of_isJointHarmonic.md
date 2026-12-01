## What this proof uses
- Standing assumptions: a CM field `E` with Weil data; nonempty finite index sets `n`, `n′` with signs `s`, `t`; integers `γ w`, `γ′ w` and doubled parameters `l w : n → ℤ`, `l′ w : n′ → ℤ` at each infinite place `w`; polynomials `Φ w` in variables indexed by `n′ × n`. {lean New.isEdge_of_isJointHarmonic} {lean New.GInf}
- Type kernels: `typeKernel l s` is `x ↦ ∏_w dsKernel (l w) (x_w)` on the real points of `U(s)`, `dsKernel (l w)` the formal degree times the conjugate of the discrete-series coefficient of parameter `l w`. When `l w` has a gap at every `w`, the complex conjugate of `typeKernel l s` is `typeKernel (−l) s`. {lean New.typeKernel} {lean New.conj_dsKernel_neg}
- Half edges: `Φ` is a half edge for `Ω` from `e` to `e′` when `e` is a cusp kernel of order `0`, `∫ ⟨Φ, Ω(x, 1) Φ⟩ conj(e x)/e(1) dx ≠ 0`, and the two lift conditions below hold for every theta kernel whose real points act through `Ω`. {lean New.IsHalfEdge}
- Half-edge lifts: the lift with `Φ` of a form of type `e` is of type `e′` once it has a level; and each polynomial vector `v` has one continuous compactly supported `α` such that every lift with `v` of a form of type `e` is the real convolution with `α` of the lift with `Φ`. {lean New.IsHalfEdge}
- Edges: `Φ` is an edge for `Ω` from `e` to `e′` when it is a half edge from `e` to `e′`, and, for `Ω` with its two groups exchanged, a half edge from `conj e′` to `conj e`. {lean New.IsEdge}
- Joint harmonics: for a dual pair `T` in Fock space, `Φ` is a joint harmonic with row parameter `l` and column parameter `l′` when `l` and `l′` match and `Φ ≠ 0` is harmonic for both actions and highest of the weights of the two lowest `K`-types; both parameters then have gaps. For the swapped pair (rows and columns exchanged), it is one with `l′`, `l`. {lean New.IsJointHarmonic} {lean New.IsJointHarmonic.swap}
- Oscillator pairs: on the Fock space of `n′ × n` matrices, `U(t)` acting by `(det g)^(γ w)` times the Weil action pulled back along `pairHom t s`, and `U(s)` by `(det h)^(−γ′ w)` times it, form an oscillator pair for `FockDualPair.std t s (γ w) (−γ′ w)`, `U(t)` on its rows; so do the swapped ones for the swapped pair. {lean New.Fock.oscillatorPair_detTwist} {lean New.OscillatorPair.swap} {lean New.Fock.detTwist}
- Products: `realPairWeil γ γ′` acts on a pure tensor `⊗_w v_w` place by place, and the Fock vector of `∏_w Φ w`, each `Φ w` in the variables of `w`, is `⊗_w` of the Fock vectors of the `Φ w`. {lean New.realPairWeil} {lean New.Fock.realWeil_piTensor} {lean New.Fock.piTensor_polyVector}
- Half edges from oscillator pairs: let `π w`, `π′ w` be an oscillator pair for `T w` (rows on `s`, columns on `t`), with `Ω (x, 1)` acting on pure tensors through `π w (x_w)` and `Ω (1, y)` through `π′ w (y_w)`, and each `Φ w` a joint harmonic for `T w` with row parameter `l w` and column parameter `l′ w` (the lemma's own). {lean New.isHalfEdge_of_oscillatorPair}
- Its conclusion: then `⊗_w` of the Fock vectors of the `Φ w` is a half edge for `Ω` from `typeKernel (−l) s` to `typeKernel l′ t`. {lean New.isHalfEdge_of_oscillatorPair}

## Proof
1. At each `w`, let `π w` and `π′ w` be the actions of `U(s)` and `U(t)` on the Fock space, the Weil action twisted by `(det h)^(−γ′ w)` and by `(det g)^(γ w)`. {lean lines 703-709}
2. They form an oscillator pair for `FockDualPair.std t s (γ w) (−γ′ w)`, and `realPairWeil γ γ′` acts on pure tensors through `π w` on the first group and `π′ w` on the second. {lean lines 710-717}
3. The Fock vector of the product is the tensor product of the Fock vectors of the `Φ w`. {lean lines 718-718}
4. The half edge from `typeKernel l s = typeKernel (−(−l)) s` to `typeKernel l′ t` comes from the swapped pairs, for which each `Φ w` is a joint harmonic with `−l w`, `l′ w`. {lean lines 719-722}
5. For the exchanged groups, `conj (typeKernel l s) = typeKernel (−l) s` and `conj (typeKernel l′ t) = typeKernel (−l′) t`, by the gaps; the original pairs give that half edge. {lean lines 723-729}

## About this proof
This shows that a product of local joint harmonics gives an edge for the real Weil action `realPairWeil γ γ′` of `U(s)` and `U(t)`, from `typeKernel l s` to `typeKernel l′ t`. Both half edges come from one lemma on oscillator pairs: applied to the swapped pairs it gives the half edge from `typeKernel l s` to `typeKernel l′ t`; applied to the original pairs, with the groups exchanged, it gives the other, once the conjugate kernels are seen to be the kernels of the negated parameters. Its users are `FitsParams.isEdge` (3.2.168), `ParamsCorrespond.isEdge_jointHarmonic` and `Exchange.isPairEdge_of_isJointHarmonic`.

## Not opened
- The proofs of the half-edge lemma, the oscillator pairs and their swap, the swap of joint harmonics, the conjugate kernels and the tensor-product facts.
- The definitions of cusp kernels, lifts, forms, the Fock space, the Weil action, the matching of parameters, harmonicity and highest vectors, beyond the words above.
