# 🎂 Bolo de Aniversário

**[▶️ Abrir o bolo](https://nathaliafranca.github.io/bolo-de-aniversario/)**

Monte um bolo de aniversário com gestos, acenda as velinhas estalando os dedos e **sopre de verdade** no microfone pra apagar. A câmera fica ao fundo, então o bolo aparece na sua frente. Dá pra **gravar o momento** e mandar um link pra aniversariante.

## Como funciona

1. **Personalize:** nome, idade, velinhas ou vela de número, 1 a 3 andares, sabor (chocolate, brigadeiro, morango, baunilha, red velvet, limão), cor da cobertura, decoração (granulado, morangos, confeitos, estrelinhas) e um recado pro cartão.
2. **Monte com gestos:**

| Gesto | O que acontece |
|---|---|
| ☝️ 1 dedo | a base cai no prato e quica |
| ✌️ 2 dedos | os outros andares |
| 3 dedos | a cobertura escorre |
| 4 dedos | a decoração chove |
| 🤙 hang loose | as velas |
| 👍 joinha | monta tudo sozinho |
| 🤘 rock (segurando) | recomeça |

3. **Acenda:** 🫰 cada estalo de dedos acende uma vela (sai uma faísca da sua mão até ela).
4. **Sopre:** 🌬️ as chamas se inclinam com o sopro e cada vela resiste um pouquinho diferente.
5. **Festa:** bandeirinhas, confete, balões (que estouram com a ponta do dedo), a melodia do Parabéns com karaokê e o cartão com o recado.

Tudo também funciona sem gestos, pelos botões da tela ou pelo teclado: `1`–`5` passos, `espaço` acende, segure `B` pra soprar, `M` monta tudo.

## 🔗 Mandar pra aniversariante

O botão **copiar link** gera um endereço com o bolo personalizado. Quem abre já vê o nome na tela de abertura, o bolo se monta sozinho e ela acende e sopra. O nome e o recado vão escritos no próprio link, sem servidor nem banco de dados.

## 🎬 Gravar

O botão **⏺ gravar** grava a tela (você, o bolo e a festa) com a música e, se o microfone estiver ligado, a sua voz cantando. No fim aparece o vídeo pra assistir e baixar, em `.mp4` quando o navegador permite, senão em `.webm`.

## 🔒 Privacidade

Câmera e microfone são processados **só no aparelho**. A gravação também acontece no navegador e o arquivo vai direto pra sua pasta de downloads.

## Por dentro

- **Bolo "2,5D":** cada andar é um cilindro visto um pouco de cima (elipses + lateral), com o recheio em faixas, sombreamento e física simples de queda com quique e "achatadinha".
- **Sopro:** a Web Audio API mede volume e frequências do microfone. Sopro = forte, concentrado nos graves e contínuo por alguns quadros (fala, música e barulhos curtos não apagam as velas).
- **Estalo:** o MediaPipe Hand Landmarker acompanha a ponta do polegar e do dedo do meio: encostaram e soltaram rápido = estalo.
- **Música:** a melodia do Parabéns é de domínio público (*Good Morning to All*, 1893), sintetizada como caixinha de música. O karaokê usa só "parabéns pra você" e o nome, porque a letra brasileira completa ainda tem direitos autorais.
- **Gravação:** `canvas.captureStream()` + o áudio da página mixado (e o microfone) num `MediaRecorder`.

## Rodar localmente

```bash
python -m http.server 8000
# abra http://localhost:8000
```
