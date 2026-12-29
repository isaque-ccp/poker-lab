// Núcleo comum: o mesmo solver monta a biblioteca de flops (nativo) e resolve turn e river dentro do app (WebAssembly).
// Cartas: 4*valor + naipe, valor 0 = 2 … 12 = A, naipes na ordem c d h s (convenção do postflop-solver).
use postflop_solver::*;

pub struct Pedido {
    pub mesa: Vec<u8>,
    pub pote: i32,
    pub stack: i32,
    pub ranges: [Vec<f32>; 2], // 0 = fora de posição, 1 = em posição; 1326 pesos
    pub simples: bool,         // árvore de um tamanho só, para calibrar
    pub agressor: usize,       // quem apostou por último na rua anterior
}

// Tamanhos: poucos de propósito, para o treino ter respostas que dá para decorar.
fn tamanhos(b: &str, r: &str) -> BetSizeOptions { BetSizeOptions::try_from((b, r)).unwrap() }

pub fn montar(p: &Pedido) -> Result<PostFlopGame, String> {
    let nada = tamanhos("", "3x");
    let flop = tamanhos(if p.simples { "50%" } else { "33%, 75%" }, "3x");
    let sobe = if p.simples { "" } else { "3x" };
    let turn = tamanhos("66%", sobe);
    let river = tamanhos("66%", sobe);
    let estado = match p.mesa.len() { 3 => BoardState::Flop, 4 => BoardState::Turn, _ => BoardState::River };
    let mut flop2 = [flop.clone(), flop];
    let mut turn2 = [turn.clone(), turn];
    let mut river2 = [river.clone(), river];
    // Quem está fora de posição e não foi o agressor passa a vez (sem donk bet).
    if p.agressor == 1 {
        match estado { BoardState::Flop => flop2[0] = nada, BoardState::Turn => turn2[0] = nada, BoardState::River => river2[0] = nada }
    }
    let sem_donk = || Some(DonkSizeOptions::try_from("").unwrap());
    let cfg = TreeConfig {
        initial_state: estado, starting_pot: p.pote, effective_stack: p.stack, rake_rate: 0.0, rake_cap: 0.0,
        flop_bet_sizes: flop2, turn_bet_sizes: turn2, river_bet_sizes: river2,
        turn_donk_sizes: sem_donk(), river_donk_sizes: sem_donk(),
        add_allin_threshold: 1.0, force_allin_threshold: 0.2, merging_threshold: 0.1,
    };
    let mut fl = [p.mesa[0], p.mesa[1], p.mesa[2]];
    fl.sort();
    let cartas = CardConfig {
        range: [Range::from_raw_data(&p.ranges[0])?, Range::from_raw_data(&p.ranges[1])?],
        flop: fl, turn: *p.mesa.get(3).unwrap_or(&NOT_DEALT), river: *p.mesa.get(4).unwrap_or(&NOT_DEALT),
    };
    PostFlopGame::with_config(cartas, ActionTree::new(cfg)?)
}

pub fn acao(a: &Action) -> (u8, i32) {
    match a { Action::Fold => (0, 0), Action::Check => (1, 0), Action::Call => (2, 0), Action::Bet(x) => (3, *x), Action::Raise(x) => (4, *x), Action::AllIn(x) => (5, *x), _ => (9, 0) }
}
// Mesma ordem de combos do Range::from_raw_data
pub fn indice(c: (u8, u8)) -> usize { let (a, b) = if c.0 < c.1 { (c.0 as usize, c.1 as usize) } else { (c.1 as usize, c.0 as usize) }; a * (101 - a) / 2 + b - 1 }

#[cfg(target_arch = "wasm32")]
mod web;
