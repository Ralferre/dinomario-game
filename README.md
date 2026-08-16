# DinoMário

Jogo de corrida infinita feito com **HTML, CSS e JavaScript puro** — sem
framework, sem dependências e sem etapa de build. Basta abrir o `index.html`.

## Como jogar

| Ação      | Teclado            | Mouse / toque        |
| --------- | ------------------ | -------------------- |
| Pular     | `Espaço` `↑` `W`   | Clique / toque na tela |
| Pausar    | `P` ou `Esc`       | Botão **Pausar**     |
| Recomeçar | `R`                | Botão **Restart**    |
| Mutar     | `M`                | Botão **Som**        |

Segurar o botão de pulo pula mais alto; soltar cedo faz um pulo curto.

Desvie dos **tubos** e dos **goombas**, colete **moedas** (contador no canto
superior direito) e sobreviva o máximo que conseguir — a velocidade aumenta
com o tempo. O recorde fica salvo no navegador.

## Como rodar

Abra o `index.html` direto no navegador (funciona via `file://`), ou sirva a
pasta para testar como em produção:

```bash
python3 -m http.server 8000
# depois acesse http://localhost:8000
```

## Estrutura

```
index.html          marcação e botões
css/style.css       layout e responsividade (não anima mais o jogo)
js/config.js        todos os números do jogo: física, velocidade, cores
js/sprites.js       desenho do personagem, inimigos, moedas e cenário
js/audio.js         música em loop + efeitos gerados por Web Audio
js/game.js          motor: estados, física, colisão, pontuação
js/main.js          controles (teclado/mouse/toque) e ajuste de tela
assets/audios/      trilha sonora (definida em CONFIG.audio.musicSrc)
assets/images/      favicon
```

### Por que o motor é em JavaScript e não em CSS

A primeira versão animava tudo com `@keyframes`. Isso impedia três coisas:
pausar de verdade, acelerar aos poucos e ter vários objetos em cena ao mesmo
tempo. Agora a posição de cada objeto é calculada quadro a quadro com
`requestAnimationFrame`, e o CSS voltou a cuidar só do layout.

### Sobre a arte

Personagem, inimigos, moedas e cenário são **desenhados por código** a partir
de uma paleta única em `config.js`. Isso garante que correr, pular e ficar
tonto sejam sempre o mesmo personagem nas mesmas cores — e que a arte seja
original, sem depender de sprites de terceiros.

Para ajustar o visual, mexa em `CONFIG.palette`. Para mudar a dificuldade,
mexa em `CONFIG.speed` e `CONFIG.spawn`.
