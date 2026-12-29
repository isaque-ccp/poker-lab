# Como refazer os dados de pré e pós-flop

Tudo roda em `solver/`. O binário vem de `cargo build --release --features nativo --bin biblioteca` e o módulo do app de
`RUSTFLAGS="-C target-feature=+simd128" cargo build --release --lib --target wasm32-unknown-unknown` (copiar para `solver/solver.wasm`).

1. `node calibrar.js solver > a.jsonl` e `biblioteca --ev < a.jsonl > solucoes.jsonl` (cerca de 25 min)
2. `node calibrar.js equidade > b.jsonl` e `biblioteca --ev < b.jsonl > equidades.jsonl` (3 min)
3. `node ajustar.js solucoes.jsonl equidades.jsonl ../dados/calibracao.json`. Há um ajuste manual aqui: desconto para mãos de cartas baixas.
4. `node preflop.js ../dados/calibracao.json saida.json 400 STACK`, um por stack (25, 35, 50, 75), e juntar em `../dados/preflop.json`.
   Mais voltas nem sempre é melhor: confira a "perda média".
5. `node biblioteca.js pedidos ../dados/preflop.json > c.jsonl`, `biblioteca < c.jsonl > r.jsonl`, `node biblioteca.js pacote r.jsonl ../dados/posflop.json`

O solver é o postflop-solver (b-inary), licença AGPL-3.0: se o app for distribuído, o código-fonte precisa ir junto.
