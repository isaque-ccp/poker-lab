// Lê um pedido JSON por linha e escreve o resultado em JSON. Uso: biblioteca [--ev] < pedidos.jsonl
use postflop_solver::*;
use serde_json::{json, Value};
use solver::*;
use std::io::{BufRead, Write};

fn nos(g: &mut PostFlopGame, hist: Vec<usize>, out: &mut Vec<Value>) {
    g.apply_history(&hist);
    if g.is_terminal_node() || g.is_chance_node() { return }
    g.cache_normalized_weights();
    let j = g.current_player();
    let acoes: Vec<_> = g.available_actions().iter().map(acao).collect();
    out.push(json!({"h": hist, "j": j, "a": acoes, "s": g.strategy(), "ev": g.expected_values_detail(j), "eq": g.equity(j)}));
    for i in 0..acoes.len() { let mut h = hist.clone(); h.push(i); nos(g, h, out) }
}

fn main() {
    let so_ev = std::env::args().any(|a| a == "--ev");
    for l in std::io::stdin().lock().lines() {
        let l = l.unwrap(); if l.trim().is_empty() { continue }
        let v: Value = serde_json::from_str(&l).unwrap();
        let nums = |x: &Value| x.as_array().unwrap().iter().map(|y| y.as_f64().unwrap() as f32).collect::<Vec<f32>>();
        let p = Pedido { simples: so_ev, mesa: flop_ou(&v["mesa"]), pote: v["pote"].as_i64().unwrap() as i32, stack: v["stack"].as_i64().unwrap() as i32, ranges: [nums(&v["oop"]), nums(&v["ip"])], agressor: v["agressor"].as_u64().unwrap() as usize };
        let t = std::time::Instant::now();
        let mut g = montar(&p).unwrap();
        let mem = g.memory_usage().1;
        g.allocate_memory(true);
        let alvo = p.pote as f32 * v["alvo"].as_f64().unwrap_or(0.005) as f32;
        let e = solve(&mut g, v["iter"].as_u64().unwrap_or(300) as u32, alvo, false);
        g.cache_normalized_weights();
        let mut o = json!({"id": v["id"], "pote": p.pote, "stack": p.stack, "agressor": p.agressor, "erro": e / p.pote as f32, "s": t.elapsed().as_secs_f32(), "mb": mem / 1048576});
        for j in 0..2 {
            let c: Vec<usize> = g.private_cards(j).iter().map(|x| indice(*x)).collect();
            o[["oop", "ip"][j]] = json!({"c": c, "ev": g.expected_values(j), "eq": g.equity(j), "w": g.normalized_weights(j)});
        }
        if !so_ev { let mut n = vec![]; nos(&mut g, vec![], &mut n); o["nos"] = json!(n) }
        println!("{}", o); std::io::stdout().flush().unwrap();
        eprintln!("{} {:.1}s erro {:.2}% {} MB", v["id"], t.elapsed().as_secs_f32(), 100.0 * e / p.pote as f32, mem / 1048576);
    }
}
fn flop_ou(v: &Value) -> Vec<u8> { v.as_array().unwrap().iter().map(|x| card_from_str(x.as_str().unwrap()).unwrap()).collect() }
