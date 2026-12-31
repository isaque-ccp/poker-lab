#!/usr/bin/env python3
# Junta os arquivos desta pasta em um único PokerLab.html, que funciona offline.
import base64,json,pathlib
F=pathlib.Path(__file__).parent;r=lambda n:(F/n).read_text(encoding="utf-8")
js="".join(r(n)+"\n" for n in ["calculo.js","base.js","motor.js","historico.js","adaptativo.js","icm-e-trainer.js","explicacao.js"])
js+="const demoHH="+json.dumps(r("exemplo.txt")).replace("</","<\\/")+"\n"+"".join(r(n)+"\n" for n in ["revisor.js","pasta.js","mao-a-mao.js","motor-pos.js","pre-flop.js","pos-flop.js","ranges.js","calculadoras.js","matematica.js","academia.js","claude.js","inicio.js"])+"show(0)"
assert "</script" not in js
eq=base64.b64encode((F/"equities.bin").read_bytes()).decode()
wasm=base64.b64encode((F/"solver/solver.wasm").read_bytes()).decode()
html=f"""<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Poker Lab</title>
<style>
{r("estilo.css")}</style>
<div id="app"><header><div class="brand group"><span class="logo">♠</span> Poker Lab</div><nav aria-label="Seções"></nav></header><main></main></div>
<script id="eqdata" type="text/plain">{eq}</script>
<script id="wasmdata" type="text/plain">{wasm}</script>
<script id="predata" type="application/json">{r("dados/preflop.json")}</script>
<script id="caldata" type="application/json">{r("dados/calibracao.json")}</script>
<script id="posdata" type="application/json">{r("dados/posflop.json")}</script>
<script>
{js}
</script></html>"""
out=F.parent/"PokerLab.html";out.write_text(html,encoding="utf-8");print(out,len(html)//1024,"KB")
