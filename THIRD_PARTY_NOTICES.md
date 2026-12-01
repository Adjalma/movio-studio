# Dependências de terceiros

O arquivo [LICENSE](LICENSE) aplica-se ao código e à documentação próprios do
Movio Studio. O repositório utiliza dependências de terceiros por meio do
`package.json` e do `pnpm-lock.yaml`; elas permanecem sujeitas às respectivas
licenças e avisos, não à licença MIT do Movio Studio.

## Dependências com condições específicas

| Componente | Licença informada | Atenção |
|---|---|---|
| Remotion 4.0.290 e pacotes relacionados | Remotion License | O uso comercial gratuito é condicionado à elegibilidade. Organizações não elegíveis precisam de licença comercial; não é permitido relicenciar derivados do próprio Remotion para comercialização. Consulte o `LICENSE.md` dos pacotes e [os termos do fornecedor](https://remotion.dev/license). |
| FFmpeg/FFprobe | Depende da compilação e dos codecs | Consulte a licença da distribuição usada e os requisitos aplicáveis à redistribuição. A instalação local não é incluída no código-fonte do projeto. |
| `@img/sharp-libvips-linux-x64` 1.0.4 | LGPL-3.0-or-later (metadados do pacote) | Observe os requisitos da licença ao redistribuir bibliotecas ou binários. |
| `caniuse-lite` | CC-BY-4.0 | Respeite atribuição para redistribuição dos dados. |

As demais dependências incluem componentes sob MIT, Apache-2.0, ISC, BSD,
Blue Oak Model License, Unlicense, 0BSD e Python-2.0. Os textos de licença
e os avisos aplicáveis podem ser consultados nos pacotes instalados.

Este documento não substitui os textos originais das licenças nem constitui
uma certificação jurídica. Antes de distribuir binários, imagens de container,
fontes ou uma aplicação hospedada, confira os termos da versão efetivamente
utilizada e os avisos necessários. Não versione `node_modules`, artefatos de
build ou mídias de terceiros.
