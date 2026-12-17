# foco

Timer de foco em blocos decrescentes (50-40-30-20-10), sem dependências. O site é o `index.html`.

- `index.html`: site pronto (gerado por `python3 src/build.py`)
- `src/`: partes do código e dados de emojis
- `sons/`: prévia dos três timbres de aviso
- `previews/`: imagens das quatro paletas
- `.github/workflows/pages.yml`: publica o site no GitHub Pages a cada push na `main`

Os dados (sessões, tarefas, notas, estatísticas) ficam no navegador (localStorage). Use Configurações → Dados para exportar um backup.
