# Criar, testar, publicar e reverter uma ferramenta

## 1. Criar o repositório

1. **Use this template** → `ImprimeAI/imprime-ai-tool-<id>` (privado, salvo decisão em contrário).
2. Escolha o modo e mova a pasta para a raiz: `git mv embed-app/* .` (ou `parametric-module/*`) e apague a outra.
3. Remova `pnpm-workspace.yaml` → `packages:` (a raiz passa a ser a ferramenta) e, no `release.yml`, troque o
   input por `tool-dir: .`.
4. Ferramentas simples (sem interface própria) não precisam de repositório: crie em `imprime-ai-tools/tools/<id>/`.

## 2. Manifesto e textos

- `manifest.json`: `id` (kebab-case, igual ao registro do site), `version` (SemVer), `kind`, `entry`
  (`worker.mjs` ou `index.html`), categoria, ícone, material, `license` e `capabilities`.
- Runtimes do Host em `capabilities.sharedRuntimes`:
  - `fonts: "^1.0.0"` → fontes Liberation em `context.fontsBaseUrl`;
  - `openscad: "^1.0.0"` → Worker do OpenSCAD em `context.openscadWorkerUrl`. A ferramenta tem a **própria**
    instância (`@imprimeai/tool-openscad`): cancelar ou estourar o tempo encerra só ela, nunca as compilações de
    modelos `.scad` dos usuários.
    - `parametric-module`: `setup(host) { configureOpenScad(host) }` e, no gerador,
      `compileScadToPlates(getOpenScadClient(), scad, { modelName, plateLabels, signal })` (cache LRU incluso);
      exemplos: `imprime-ai-tools/tools/{parametric-box,gridfinity,molds}`.
    - `embed-app`: `new OpenScadClient({ workerUrl, fontsBaseUrl })` no `onInit` (ver `imprime-ai-tool-stl-splitter`).
- Mesa da impressora: `context.maxBedMm` (no Worker, `ctx.host.maxBedMm`).
- Imagens enviadas pelo usuário: `rasterizeImageBlob` / `traceImageFileToShapes` (`@imprimeai/tool-geometry`)
  funcionam no Worker (`createImageBitmap` + `OffscreenCanvas`).
- `locales/{pt,en,es}.json` com as mesmas chaves (o `imprime-tool validate` confere).

## 3. Código

### parametric-module

`src/tool.ts` exporta `defineParametricTool({ id, schema, presets, generate })`; `src/worker.ts` chama
`runParametricToolWorker(tool)`. Regras de visibilidade são declarativas (`{ op: 'truthy', field }`).
Avisos podem ser `ToolMessage` (`{ key, params, text }`) para o Host traduzir.

### embed-app

Projeto Vite + Vue + Tailwind com o preset de `@imprimeai/tool-ui-tokens` (mesmo visual do site, claro e escuro).

- `src/tool.ts`: schema, presets, `autoGenerate` (Three.js: `true`; OpenSCAD: `false`) e `generate`.
- `src/studio.ts` (`useEmbedStudio`): mesmo comportamento do estúdio do site (presets, restaurar padrões,
  mudanças pendentes, cache, nova geração cancela a anterior).
- `src/main.ts`: `createToolEmbedBridge` liga o app ao Host:
  - `onInit(context)`: idioma, tema, mesa (`maxBedMm`), runtimes;
  - resultados gerados pelo app vão com `bridge.publishPreview(output)`; `bridge.setState(busy, error)` controla o
    spinner e a mensagem de erro do visualizador;
  - `onGenerate(mode, signal)`: o Host pede o resultado atual para exportar/imprimir.
- Campos próprios (`type: 'custom'`) ficam em `src/components/field-components.ts`.
- O build gera um único JS e CSS; o `imprime-tool build` grava SRI no `index.html`.

**Segurança:** o iframe é same-origin com `allow-scripts allow-same-origin`. Isso **não** isola código malicioso
(o app enxerga o DOM e o armazenamento do site). O modelo vale só para ferramentas first-party, revisadas e
publicadas pelo publicador central. O protocolo não depende de same-origin, então uma ferramenta não confiável
poderia, no futuro, rodar em origem dedicada sem mudar o código.

## 4. Desenvolver e testar

```bash
pnpm install
pnpm run check      # typecheck + testes + validate (+ build no embed-app)
pnpm run dev        # dev-host do SDK em http://127.0.0.1:5178 (com --fonts/--openscad do imprime-ai-ui)
pnpm run build      # dist/tools-runtime/<id>/<versão>/ + SHA256SUMS + THIRD_PARTY_LICENSES.txt
```

- `parametric-module`: `runToolContractSuite` (`@imprimeai/tool-testing`) exige payload válido, malha fechada,
  sem triângulos degenerados, `min.z = 0`, 3MF válido e cancelamento.
- Migração de ferramenta existente: compare a saída com o gerador antigo (veja os testes de paridade de
  `keychains` e `stl-splitter`).
- No site local, sem publicar:

```bash
pnpm -C ../imprime-ai-ui run install:tools "$PWD/dist"
pnpm -C ../imprime-ai-ui dev                          # abre /tools/<id>
pnpm -C ../imprime-ai-ui run install:tools --clean    # volta ao registro local
```

## 5. Publicar

1. Bump de `version` no `manifest.json` e merge na `main` (CI verde). Versões publicadas são imutáveis.
2. **Actions → release**: roda o CI e cria o Release `<id>-v<versão>` com o tarball e o `.sha256`
   (sem credenciais OCI).
3. `ImprimeAI/imprime-ai-tool-publisher` → **catalog-publish-dev** (`repo`, `tag`) → validar em dev →
   **catalog-promote-prod** (`id`, `version`).

## 6. Reverter

`imprime-ai-tool-publisher` → **catalog-rollback** (`environment`, `id`, `version` já publicada). Só o
`activeVersion` do catálogo muda; os arquivos de todas as versões continuam no bucket. Se o catálogo estiver
indisponível ou a ferramenta falhar ao iniciar, o site usa a versão local (enquanto ela existir).
