# 🌙 Obby ASMR 3D - Parkour Relaxante no Navegador

Projeto 100% construído em **HTML5 + CSS3 + JavaScript puro**, com **Three.js carregado via CDN** e sons procedurais gerados via **Web Audio API**.

Não precisa de compilação, bundlers ou `npm install`.

---

## 📁 Arquivos do Projeto
- `index.html`: Estrutura da página, HUD de pontuação/combo, modais e controles mobile.
- `style.css`: Estilização Glassmorphism em tons pastel e layouts responsivos.
- `game.js`: Código JavaScript completo do jogo (Áudio procedural ASMR, física do personagem Roblox, câmera em 3ª pessoa suave, materiais sensoriais, fases e modo zen).
- `server.js`: Servidor local nativo em Node.js (sem dependências externas) para testar rapidamente.

---

## 🧈 Materiais ASMR Implementados
1. **Manteiga Salgada (Salted Butter 4oz)**: Barra amarela com rótulo azul clássico. Ao pousar, amassa com física elástica (squash), solta respingos e som cremoso de *"squish"*, deixando pegadas temporárias.
2. **Slime Elástico**: Superfície translúcida que ondula proceduralmente (*wobble*) e serve como trampolim elástico para saltos altos com som de *"glub-boing"*.
3. **Cera Quebradiça**: Racha gradualmente ao ser pisada. Após ~1s, quebra em múltiplos cacos que despencam com física real e som crocante de estalo (*crispy snap*), remontando-se depois de 3.5s.
4. **Plástico Bolha (Bubble Wrap)**: Matriz de bolhas que estouram individualmente sob os pés do personagem com som estalado *"pop"* e deformação visual.
5. **Areia Cinética**: Textura macia com som granulado suave e partículas ao caminhar.

---

## 🎮 Como Jogar
- **Mover**: `W A S D` ou `Setas`
- **Pular**: `Espaço` (com Coyote Time e Jump Buffer)
- **Correr**: `Shift`
- **Girar Câmera**: Clique e arraste com o mouse
- **Pausar**: `ESC` ou botão ⏸️ no topo
- **Mobile / Touch**: Joystick virtual na esquerda e botão "PULAR" na direita.

---

## 🚀 Como Rodar
Você pode abrir o projeto de duas formas:
1. **Direto no terminal (recomendado para habilitar Web Audio)**:
   ```bash
   node server.js
   ```
   Acesse **http://localhost:3000/** no seu navegador.
2. **Ou abrindo diretamente o arquivo `index.html`** em qualquer navegador moderno.
