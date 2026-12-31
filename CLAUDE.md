# Plierfy

PWA pessoal de elétrica (uso do Matheus, eletricista em Brasília). Dimensiona bitola de cabo e disjuntor pela NBR 5410, com quadro de cargas, montagem visual do quadro e referência de normas. Padrão de entrada: Neoenergia Brasília. Funciona offline.

Produção: https://plierfy.vercel.app (Vercel, deploy automático a cada push na `main`).

## Estrutura

- HTML, CSS e JS puros. Sem build, sem framework, sem dependências.
- `index.html`: página de apresentação, com botão "Adicionar à tela inicial" (beforeinstallprompt no Android, instruções no iOS).
- `manifest.webmanifest` e `sw.js`: únicos, na raiz, escopo `/`. `start_url` é `/app/index.html`.
- `app/sw.js`: service worker legado. Só existe para se desinstalar e limpar cache em instalações antigas. Não adicionar lógica nele.
- `app/index.html`: carrega, nesta ordem, `tabelas.js`, `data.js`, `calc.js`, `app.js`.
- `app/tabelas.js` (`window.TAB`): tabela 36 da NBR 5410 (A1 a G, cobre e alumínio, PVC e EPR), agrupamento Ref1 a Ref5, temperatura ar e solo, resistências.
- `app/data.js` (`window.DATA`): disjuntores padrão, margem de 5% para carga contínua, presets de equipamentos, categorias Neoenergia, textos de normas.
- `app/calc.js` (`window.ENG`): motor de cálculo. `dimensionar(f, D)` devolve seção, disjuntor, Iz, queda de tensão.
- `app/pdf.js` (`window.PDF`): gerador de PDF próprio, sem dependências (Helvetica/Helvetica-Bold WinAnsi, retângulos, linhas, texto horizontal e vertical, coordenadas em mm). Carregado antes do `app.js` e no precache do `sw.js`.
- `app/app.js`: interface (abas Início, Calcular, Quadro, Montagem, Normas, Ajustes). Estado em `localStorage`, chave `eletrica.v1`.

## Serviços e quadros

- `S.servicos = [{id, nome, quadros:[{id, nome, it, bays, pentes, wires, cap, zoom}]}]`, quadro aberto em `S.cur = {s, q}`.
- `S.it`, `S.bays`, `S.pentes`, `S.wires`, `S.cap` e `S.zoom` são getters/setters não enumeráveis que apontam para o quadro aberto (`curQ()`). Por isso o resto do código usa `S.it` normalmente. Trocar de quadro: `abrirQ(s, q)`.
- `load()` migra o formato antigo (quadro único na raiz) para o serviço "Meu serviço".
- Tela Início (`vInicio`): selecionar, criar, renomear e excluir serviços; adicionar, abrir, renomear e excluir quadros. O topo mostra `serviço › quadro` e volta para o Início ao tocar.
- `app/styles.css`: estilo (paleta Sollun: fundo #0b0a14, laranja #d97543, ciano #7dd3d8).

## Desfazer / refazer

- Botões ↶ ↷ (`#undo`, `#redo`) na fileira do zoom da Montagem, depois do +, com o mesmo estilo `.seg`. Ctrl+Z / Ctrl+Y (ou Ctrl+Shift+Z) funcionam em qualquer aba, fora de campos de texto.
- `save()` empilha o estado anterior em `UN` (até 60 passos, só na memória da sessão) e limpa `RE`. Saves da mesma ação (mesmo ciclo de eventos) viram um passo só. Mudança só de zoom ou de quadro aberto não entra.
- `voltar(de, para, msg)` restaura o JSON, recria `S` com `load()` e redesenha a aba atual.
- Na inicialização o estado migrado é gravado sem entrar no histórico.
- Topo: alicate (`app/icons/alicate.png`, no precache) + "Plierfy".

## Regras do cálculo (não quebrar)

- Ib ≤ In ≤ Iz. O disjuntor é o menor padrão estritamente acima de Ib; carga contínua (chuveiro, wallbox, ar-condicionado, motor) usa Ib × 1,05.
- Circuito exclusivo (chuveiro, wallbox) usa fator de agrupamento 1.
- Presets podem ter `minIn` (disjuntor mínimo do equipamento).
- Queda de tensão máxima 4% em circuito terminal. Método AC: resistência a 70 °C (PVC) ou 90 °C (EPR), efeito pelicular e de proximidade, reatância.
- Só 127 V e 220 V. Sem 380 V.
- Fases: R = A (preto), S = B (vermelho), T = C (branco).
- Conferências feitas: 7500 W 220 V dá 6 mm² e 40 A; wallbox 7,4 kW 220 V dá 6 mm² e 40 A; 5500 W 127 V dá 10 mm² e 50 A.
- Ao mexer em `tabelas.js`, conferir contra a NBR 5410 ou o guia Prysmian. Um valor de B1 35 mm² já esteve errado (o certo é 110 A).

## Edição de circuito

- A folha de edição pede **potência em W** (soma dos aparelhos do circuito) e tensão (127/220 V); a corrente `c.ib` é calculada (`ibDe`). Mostra o disjuntor mínimo com a margem de carga contínua e `minIn`.
- `load()` converte valores em watts que foram digitados no antigo campo "Carga (A)".

## Montagem (SVG)

- Desenhada em SVG (`boardSVG`, `modSVG`). 1 módulo DIN = 36 px (1 px = 0,5 mm). Cada baia é uma linha única de até `S.cap` módulos (12/18/24/30, padrão 30).
- Estado: `S.bays` (ordem dos módulos), `S.pentes` (`{fases:'R'|'RS'|'RST', bay, start, len}`), `S.wires` (`{a, b, cor, s}`), `S.zoom`.
- Bornes: `id|t|polo` (entrada), `id|b|polo` (saída), `IN|R..PE` (entrada de energia), `BAR|N` e `BAR|PE` (barramentos embaixo).
- `route()` roteia os cabos só pelas calhas entre baias e pelos canais laterais, com pista própria por trecho (coloração de intervalos). Cabo nunca passa por cima de módulo. A altura das calhas cresce com o número de cabos.
- Arrastar: segurar 300 ms no toque, 5 px no mouse. Disjuntores mudam de posição e de baia; pentes encaixam no módulo mais próximo.
- "Criar conexão": toca ponto A, depois ponto B. A cor é sugerida pelo borne (azul N, verde PE, R preto, S vermelho, T branco).
- `obs()` confere cores e ligações (NBR 5410, 6.1.5.3), curto entre fases, seção do cabo contra o disjuntor (cobre PVC B1), DPS no PE e no mínimo 4 mm², fases do pente contra o cadastro.

## Etiqueta da tampa

- Montagem → "Imprimir etiqueta da tampa" (`printSheet`). "Salvar PDF" gera o arquivo com `etiquetaPDF()` (pdf.js) e `salvarPDF()` entrega: no celular abre o compartilhar (`navigator.share` com arquivo), no computador baixa. "Imprimir pelo navegador" usa o caminho antigo (`printHTML`, `#print`, `window.print()`). A4 deitada, sem cabos.
- Escala real: 1 módulo = 18 mm (alinha com os disjuntores); baia longa sai em partes de até 15 módulos. "Caber na folha" encolhe a baia inteira numa linha.
- Circuitos numerados na ordem das baias; nome na vertical com fonte calculada para caber (até 2 linhas). Opcional: vagas como RESERVA e lista de circuitos.

## Cache e PWA

Ao mudar arquivos do app, subir a versão do cache em `sw.js` (`plierfy-v12` hoje). Os arquivos html, js e webmanifest usam rede primeiro. Ajustes tem o botão "Limpar cache e atualizar".

## Convenções

- Texto da interface em português do Brasil.
- Preferir mudanças pequenas e diretas. Não introduzir build nem bibliotecas sem pedido.
- Testar no navegador (celular e desktop) e conferir o cálculo com os casos acima antes de dar push.
