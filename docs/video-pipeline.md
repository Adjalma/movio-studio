# Pipeline de vídeo — Movio Studio

## A timeline é o contrato

`packages/video-types/src/timeline.schema.ts` define `videoTimelineSchema` — o único formato que trafega entre editor (Fase 3), IA (Fase 5), preview e worker (Fase 4). Toda escrita em `video_timelines.timeline` passa por esse schema antes de ser salva; todo render usa uma versão imutável já validada.

Regras de validação já implementadas e testadas (`packages/video-types/src/timeline.schema.test.ts`):

- Canvas fixo: `1080×1920 @ 30fps` (`z.literal`, não número livre).
- `canvas.durationMs` ≤ `MAX_TIMELINE_DURATION_MS` (3 minutos no MVP).
- Cenas não podem se sobrepor (overlays são a exceção — servem exatamente para camadas simultâneas).
- Nenhuma cena pode ultrapassar a duração total do canvas.
- Legendas (`caption.endMs > caption.startMs`) e overlays (`endMs > startMs`) validados.
- Schema `strict()`: campos desconhecidos são rejeitados, não ignorados silenciosamente.

Tempos são sempre em **milissegundos** internamente (nunca segundos/frames misturados no schema — a conversão para frames acontece só na borda com o Remotion, em `packages/video-compositions/src/utils/frames.ts`).

## Resolução de assets (timeline → composition)

A timeline referencia mídia por `assetId` (UUID). Compositions Remotion não podem consultar o Supabase (ver `docs/architecture.md`), então o worker resolve cada `assetId` para uma URL local/assinada válida durante todo o render, e monta:

```ts
{ timeline: VideoTimeline, assetUrls: Record<assetId, url> }
```

Esse é o `compositionInputPropsSchema`, validado antes de chamar `selectComposition()`/`renderMedia()` (Fase 4).

## Templates e o engine compartilhado

`packages/video-compositions/src/compositions/TimelineRenderer.tsx` é o motor único que:

1. Renderiza cada cena (`Scene.tsx`) dentro de um `<Sequence>` posicionado por `msToFrames(scene.startMs, fps)`.
2. Aplica efeito contínuo da cena (`zoom-in`, `zoom-out`, `pan-left`, `pan-right`, `ken-burns`) via `getSceneEffectStyle` — interpolado ao longo de toda a duração da cena.
3. Aplica transição de saída (`fade`, `slide-left`, `slide-up`, `zoom`) nos últimos ~350ms da cena via `getTransitionOutStyle`.
4. Renderiza a legenda da cena (`Caption.tsx`), se houver, dentro da janela `[caption.startMs, caption.endMs]` **relativa ao início da cena**.
5. Toca música/narração (`<Audio>`) com os volumes de `timeline.audio`.
6. Renderiza overlays (`Overlay.tsx`: `text`, `cta`, `progress-bar`, `watermark`) nas suas próprias janelas de tempo, absolutas em relação à timeline inteira.
7. Renderiza a marca d'água persistente de `branding`, se habilitada.

Os 5 templates (`QuickList`, `ExplainerBroll`, `BeforeAfter`, `SocialProof`, `ProductShowcase`) envolvem esse engine e adicionam só a decoração específica da seção 10 do doc mestre — nenhum duplica a lógica de cena/áudio/overlay.

| Template key | Decoração específica |
|---|---|
| `quick-list` | Badge numerado (1, 2, 3…) sobre cada cena |
| `explainer-broll` | Gradiente inferior para legibilidade da legenda |
| `before-after` | Rótulo "ANTES"/"DEPOIS" por cena (`template.config.beforeSceneIds`/`afterSceneIds`, ou metade/metade por padrão) |
| `social-proof` | Vinheta + badge de resultado opcional (`template.config.resultBadgeText`) |
| `product-showcase` | Sticker de preço/oferta opcional (`template.config.priceLabel`) |

## FFmpeg / FFprobe (`packages/video-processing`)

Implementado na Fase 0:

- `runProcess()` — execução segura (array de args, timeout, captura de log truncada e mascarada).
- `probeMedia()` — roda `ffprobe -show_format -show_streams`, normaliza duração (ms), dimensões, fps, codecs e presença de áudio. Popula `video_assets.metadata` a partir da Fase 2.
- `checkFfmpegAvailable()` / `checkFfprobeAvailable()` — usados pelo health check do worker (`GET /health`).
- `assertSafeMediaPath()` — valida path absoluto, dentro do diretório do job, extensão permitida.

Ainda não implementado (decisão de escopo, não esquecimento — ver "Decisão de escopo" abaixo):

- Normalização de vídeo antes de compor (trim/velocidade/crop/scale/pad via FFmpeg direto), mixagem de áudio com ducking fora do que o Remotion já faz na composição, normalização de loudness.

## Pipeline de renderização (Fase 4 — implementado)

`apps/video-renderer/src/render/renderPipeline.ts` (`processRenderJob`):

1. Busca o job, o projeto e a timeline **imutável** referenciada por `timeline_id`.
2. Revalida a timeline com `videoTimelineSchema` (defesa em profundidade — já foi validada ao salvar).
3. Gera signed URLs de leitura (1h) para todos os assets do projeto.
4. Resolve o bundle Webpack de `packages/video-compositions` uma vez por processo do worker (`bundleCompositions.ts`) e reaproveita entre jobs — bundlar de novo a cada job custaria dezenas de segundos à toa.
5. `selectComposition()` + `renderMedia()` (`@remotion/renderer`) com `inputProps = {timeline, assetUrls}`, progresso mapeado para 25–85%.
6. `renderStill()` no frame 0 para a thumbnail.
7. Valida que o MP4 de saída existe e tem tamanho > 0 antes de tratar como sucesso.
8. Upload de vídeo + thumbnail para o bucket `video-renders`.
9. Atualiza `video_render_jobs` e `video_projects` (status, paths, timestamps).
10. `finally`: remove o diretório temporário do job sempre — sucesso, falha ou cancelamento.

### Decisão de escopo: assets via signed URL, não download+normalização prévia

O plano original (seção 13 do doc mestre) previa baixar os assets para um diretório temporário e normalizá-los com FFmpeg antes de compor. Implementado em vez disso: os componentes Remotion (`OffthreadVideo`/`Img`) recebem as signed URLs diretamente e o próprio Chrome headless do Remotion faz o fetch durante o render — um padrão suportado oficialmente pelo Remotion. Isso entrega um pipeline real e funcional sem a complexidade adicional de uma etapa de normalização separada. Normalização prévia (útil para codecs/frame rates exóticos) fica documentada aqui como melhoria futura, não implementada silenciosamente como se já estivesse pronta.

### Cancelamento cooperativo (implementado)

`POST /api/projects/[id]/render/cancel` marca `cancel_requested_at`. O worker verifica esse campo antes de iniciar o render pesado e faz polling a cada 2s durante `renderMedia()`, chamando `cancel()` (API própria do Remotion, `makeCancelSignal()`) quando detecta o pedido — não é um botão decorativo.

## Progresso do render (implementado)

| % | Etapa |
|---|---|
| 5% | Preparando job |
| 15% | Validando timeline/assets |
| 25–85% | Renderizando composição (Remotion) |
| 90% | Gerando thumbnail |
| 95% | Enviando arquivos |
| 100% | Concluído |

## Retry (implementado)

- `classifyError()` (`apps/video-renderer/src/render/classifyError.ts`) decide se um erro é retryable: erros de validação Zod e cancelamento nunca são retried; erros de rede/timeout (`ECONNRESET`, `ETIMEDOUT`, `fetch failed`, etc.) são.
- Retry não usa o mecanismo nativo de `attempts` do BullMQ (que reprocessa cegamente) — o worker decide, incrementa `video_render_jobs.attempt`, e só reagenda (com backoff exponencial, máx. 60s) se `classification.retryable && attempt < max_attempts`.
- Jobs travados (sem heartbeat) ainda não têm um processo de limpeza automático — pendente para `docs/runbook.md`/Fase 6.

As transições de status válidas de `video_render_jobs` estão codificadas em `packages/video-types/src/status.ts` (`canTransitionRenderJobStatus`).

## O que ainda não foi validado ao vivo

O pipeline foi validado por `typecheck`/`lint`/testes unitários e pela API de enfileiramento (criação do job + mensagem no Redis). A execução completa `renderMedia()` dentro do container Docker (que depende do Chrome headless baixado via `ensureBrowser()` no build da imagem) **não foi exercida de ponta a ponta nesta sessão** — é o próximo passo de validação recomendado antes de considerar a Fase 4 pronta para produção.
