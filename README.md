# imprime-ai-tool-template

Template oficial para criar ferramentas paramétricas 3D da Imprime AÍ em repositório próprio
(`imprime-ai-tool-<id>`), nos dois modos suportados pelo Host (`imprime-ai-ui`):

| Pasta | Modo | Quando usar | Exemplo real |
| :--- | :--- | :--- | :--- |
| [`parametric-module/`](parametric-module) | Web Worker | O formulário padrão do estúdio basta (números, seleção, cor, texto, arquivo). O Host desenha o formulário a partir do schema. | `imprime-ai-tools/tools/*` (keychains, gridfinity...) |
| [`embed-app/`](embed-app) | iframe no painel de parâmetros | A ferramenta precisa de interface própria (diagramas clicáveis, mapas, pré-análise de arquivo). O app é dono do formulário; o Host mostra o resultado no visualizador 3D do site e cuida de exportar e imprimir. | `imprime-ai-tool-stl-splitter`, `imprime-ai-tool-travel-map` |

Os dois exemplos funcionam como estão e passam no CI deste repositório. O passo a passo de criação,
desenvolvimento local, testes, publicação e rollback está em
[docs/CREATION_AND_RELEASE.md](docs/CREATION_AND_RELEASE.md).

## SDK

Pacotes `@imprimeai/tool-*` no GitHub Packages ([imprime-ai-tool-sdk](https://github.com/ImprimeAI/imprime-ai-tool-sdk)).
O pnpm 12 ignora `${VAR}` no `.npmrc` do repositório: a credencial de leitura (`read:packages`) vai na config
de usuário (`~/.config/pnpm/auth.ini` localmente; `actions/setup-node` no CI, já feito pelos workflows reutilizáveis).

## Licença

MIT (código de exemplo). Cada ferramenta define a própria licença no `manifest.json`.
