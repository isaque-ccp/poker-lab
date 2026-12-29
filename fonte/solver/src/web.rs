// Interface mínima para o app: memória compartilhada e funções simples, sem bibliotecas extras.
use crate::*;
static mut ENT: Vec<f32> = Vec::new();
static mut SAI: Vec<f32> = Vec::new();
static mut JOGO: Option<PostFlopGame> = None;

// Entrada: [n cartas, cartas…, pote, stack, agressor, iterações, alvo, 1326 oop, 1326 ip]
#[no_mangle] pub extern "C" fn entrada(n: usize) -> *mut f32 { unsafe { ENT = vec![0.0; n]; (*(&raw mut ENT)).as_mut_ptr() } }
#[no_mangle] pub extern "C" fn saida() -> *const f32 { unsafe { (*(&raw const SAI)).as_ptr() } }
fn guardar(v: Vec<f32>) -> usize { let n = v.len(); unsafe { SAI = v }; n }

// Resolve e devolve o erro (fração do pote), ou negativo se o pedido é inválido.
#[no_mangle] pub extern "C" fn resolver() -> f32 {
    let e = unsafe { &*(&raw const ENT) };
    let n = e[0] as usize; let k = n + 1;
    let p = Pedido { simples: false, mesa: e[1..k].iter().map(|x| *x as u8).collect(), pote: e[k] as i32, stack: e[k + 1] as i32, agressor: e[k + 2] as usize, ranges: [e[k + 5..k + 1331].to_vec(), e[k + 1331..k + 2657].to_vec()] };
    unsafe { JOGO = None }
    match montar(&p) {
        Err(_) => -1.0,
        Ok(mut g) => { if g.memory_usage().1 > 1_200_000_000 { return -2.0 } g.allocate_memory(true); let r = solve(&mut g, e[k + 3] as u32, p.pote as f32 * e[k + 4], false); unsafe { JOGO = Some(g) } r / p.pote as f32 }
    }
}
// Vai até um nó (lista de jogadas em ENT) e escreve:
// [tipo, jogador, nº de ações, (tipo, valor)…, nº de combos do jogador, nº do outro, índices, pesos, equity, estratégia por ação, EV por ação, índices do outro, pesos do outro]
// tipo: 0 decisão, 1 carta a dar, 2 fim
#[no_mangle] pub extern "C" fn no(n: usize) -> usize {
    let g = unsafe { (*(&raw mut JOGO)).as_mut().unwrap() };
    let h: Vec<usize> = unsafe { (&*(&raw const ENT))[..n].iter().map(|x| *x as usize).collect() };
    g.apply_history(&h);
    if g.is_terminal_node() { return guardar(vec![2.0]) }
    let chance = g.is_chance_node();
    if !chance { g.cache_normalized_weights() }
    let j = if chance { 0 } else { g.current_player() };
    let ac: Vec<(u8, i32)> = if chance { vec![] } else { g.available_actions().iter().map(acao).collect() };
    let mut o = vec![if chance { 1.0 } else { 0.0 }, j as f32, ac.len() as f32];
    for (t, v) in &ac { o.push(*t as f32); o.push(*v as f32) }
    let ids = |q: usize| g.private_cards(q).iter().map(|x| indice(*x) as f32).collect::<Vec<_>>();
    let (a, b) = (ids(j), ids(1 - j));
    o.push(a.len() as f32); o.push(b.len() as f32);
    o.extend(&a); o.extend(g.weights(j));
    if !chance { o.extend(g.equity(j)); o.extend(g.strategy()); o.extend(g.expected_values_detail(j)) }
    o.extend(&b); o.extend(g.weights(1 - j));
    guardar(o)
}
