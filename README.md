# Poker Lab

App pessoal para estudar poker (No-Limit Hold'em, Sit & Go e MTT). Funciona offline e em português.

- **Trainer:** push/fold com ICM, pré-flop de 25 a 75 BB e pós-flop do flop ao river
- **Ranges:** push/fold, pré-flop por posição e flops resolvidos
- **Revisor:** importa históricos do PokerStars e aponta as decisões que custaram mais. No app de Mac, lê sozinho os torneios terminados da pasta do PokerStars
- **Calculadoras, Matemática e Academia:** EV, equity, ICM e aulas curtas
- **Perguntar ao Claude:** copia a decisão aberta, com os números já calculados, para você colar em uma conversa no Claude. O app não envia nada

Use só para estudar, fora das mesas.

## Abrir

Baixe `PokerLab.html` e abra no navegador. Não precisa instalar nada.

Para gerar o app de Mac (macOS 14 ou mais novo, com as ferramentas de linha de comando da Apple):

```sh
./fonte/montar-app.sh
```

## Alterar

O código fica em `fonte/`. `PokerLab.html` é gerado: não edite direto. Para gerar só ele:

```sh
python3 fonte/montar.py
```

Os dados de pré e pós-flop já vêm prontos. Para refazê-los, veja [fonte/LEIA-ME-dados.md](fonte/LEIA-ME-dados.md).

## Limites

Os ranges pré-flop são aproximados: 9-max, sem ante, stacks iguais, valor em fichas e um desconto manual para cartas baixas. O pós-flop é sempre entre dois jogadores, com poucos tamanhos de aposta e sem ICM.

No Revisor, raise pequeno, limp e call para ver o flop são comparados com fold e all-in. O valor deles é uma estimativa: no máximo um adversário continua, quem ataca vai all-in e o flop usa a média das soluções do solver. Com dois ou mais adversários no flop, a jogada fica sem nota.

## Licença do solver

O pós-flop usa o [postflop-solver](https://github.com/b-inary/postflop-solver), de b-inary, sob [AGPL-3.0](fonte/solver/postflop-solver/LICENSE). Quem distribuir o app precisa disponibilizar também o código-fonte.
