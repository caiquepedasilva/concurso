# Painel de Estudos — PRF, INSS e PC-TO

Sistema estático (HTML, CSS e JavaScript puros, sem build) construído a partir dos relatórios das Fases 1 a 9 em [`docs/`](docs/). Pode ser publicado direto no GitHub Pages.

## O que tem

| Seção | Fonte nos relatórios |
|---|---|
| **Visão geral**: situação dos concursos, contagem regressiva das provas da PC-TO, lacunas da pesquisa | Fases 1, 2 e 9 |
| **Editais**: matriz disciplina × concurso (itens, profundidade, legislação) | Fases 2 e 5 |
| **Prioridades**: Alta/Média/Baixa, ajustadas pelo cargo em foco | Fase 7 |
| **Plano semanal**: grade de 12 h com checklist e horas por disciplina | Fase 8 |
| **Base legal**: normas com alertas de revogação e atualização | Fase 6 |
| **Bancas**: Cebraspe e FUNCAB, distratores, critérios de dificuldade | Fase 3 |
| **Simulado**, **Caderno de erros**, **Banco de questões**, **Progresso** | Fases 3 e 4 |

O seletor **Foco** (topo) recalcula prioridades, plano e simulados. O cargo **Delegado** está descartado: os dados continuam em `data/`, mas ficam ocultos até marcar a opção no rodapé.

## Regras herdadas dos relatórios

- Nenhum percentual estatístico inventado: só contagens oficiais de itens dos editais. Valores com "~" são aproximações dos próprios relatórios.
- Questões 100% inéditas e autorais, com os metadados da Fase 4 (id, disciplina, assunto, dificuldade, tipo de raciocínio, formato, gabarito, base legal, situação de validação). **Confira sempre a lei seca antes de confiar num gabarito.**
- Legislação vigente em 2026 (ex.: Lei 14.133/2021, não a 8.666/1993).
- Correção igual à das bancas: Certo/Errado = +1 / −1 / 0; múltipla escolha A–E = +1 / 0 (sem penalidade, como nos editais da PC-TO 2026).

## Estrutura

```
docs/            relatórios originais (fonte de verdade)
data/            JSON extraído dos relatórios + banco de questões
assets/css/      estilos (tema claro/escuro automático)
assets/js/       store.js (localStorage), app.js (rotas e telas)
index.html
```

Cada registro dos JSON indica o arquivo/seção de origem em `fonte`.

## Como rodar localmente

O navegador bloqueia `fetch` em `file://`. Use um servidor estático na raiz do projeto:

```bash
python -m http.server 8000
# abra http://localhost:8000
```

## Publicar no GitHub Pages

1. No repositório: **Settings → Pages**.
2. **Source**: *Deploy from a branch* → branch `main`, pasta `/ (root)`.
3. O site fica em `https://<usuario>.github.io/concurso/`. Todos os caminhos são relativos.

## Dados e privacidade

O progresso (simulados, erros, plano) fica **apenas no `localStorage` do seu navegador**. Use **Progresso → Exportar** para backup ou para levar a outro dispositivo. Não há backend nem chaves de API.

## Como ampliar o banco de questões

Edite `data/questoes.json` seguindo o formato existente:
`id`, `cargos`, `disciplina` (id de `disciplinas.json`), `assunto`, `subassunto`, `formato` (`CE` ou `ME`), `dificuldade` (Fácil/Média/Difícil, critérios da Fase 3), `raciocinio`, `enunciado`, `alternativas` (só `ME`), `gabarito`, `comentario`, `base`.

## Fluxo de trabalho (git)

`main` (produção) e `develop` (desenvolvimento). Novas funcionalidades em `feature/<descricao>`, com commits no padrão Conventional Commits em português.
