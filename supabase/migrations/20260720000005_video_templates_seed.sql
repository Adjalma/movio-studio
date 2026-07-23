-- Seeds the 5 MVP templates (master doc, seção 10).
--
-- `default_timeline` here is a *scaffolding blueprint* (scene count,
-- default duration/effect/transition/caption per slot), not a directly
-- renderable VideoTimeline — a real timeline's scenes must reference real
-- video_assets.id values that don't exist yet at seed time. The Fase 3
-- wizard uses this blueprint to scaffold a new project's timeline once the
-- user has attached real assets to each slot. Rendering always goes through
-- `videoTimelineSchema` (packages/video-types) regardless of how the
-- timeline was scaffolded.
--
-- `config_schema` is a light JSON Schema describing the fields the Fase 3
-- editor should render for `timeline.template.config` (consumed by the
-- matching Remotion composition in packages/video-compositions).

insert into public.video_templates (key, name, description, category, composition_id, default_timeline, config_schema)
values
(
  'quick-list',
  'Lista rápida',
  'Ganchos como "3 erros", "3 dicas" ou "3 passos" — contador visual, cortes rápidos e CTA final.',
  'lista',
  'quick-list',
  $json${
    "canvas": { "width": 1080, "height": 1920, "fps": 30, "backgroundColor": "#000000" },
    "audio": { "musicVolume": 0.4, "voiceoverVolume": 1, "originalAudioVolume": 0, "duckOriginalAudio": false },
    "branding": { "watermarkEnabled": false },
    "sceneDefaults": [
      { "durationMs": 4000, "fit": "cover", "effect": "none", "transitionOut": "cut", "caption": { "style": "highlight", "position": "bottom" } },
      { "durationMs": 4000, "fit": "cover", "effect": "none", "transitionOut": "cut", "caption": { "style": "highlight", "position": "bottom" } },
      { "durationMs": 4000, "fit": "cover", "effect": "none", "transitionOut": "fade", "caption": { "style": "highlight", "position": "bottom" } }
    ]
  }$json$::jsonb,
  '{"type":"object","properties":{}}'::jsonb
),
(
  'explainer-broll',
  'B-roll explicativo',
  'Dicas, educação e autoridade — narração opcional sobre fotos/vídeos de fundo, legendas grandes.',
  'educativo',
  'explainer-broll',
  $json${
    "canvas": { "width": 1080, "height": 1920, "fps": 30, "backgroundColor": "#000000" },
    "audio": { "musicVolume": 0.3, "voiceoverVolume": 1, "originalAudioVolume": 0.1, "duckOriginalAudio": true },
    "branding": { "watermarkEnabled": false },
    "sceneDefaults": [
      { "durationMs": 5000, "fit": "cover", "effect": "ken-burns", "transitionOut": "fade", "caption": { "style": "default", "position": "bottom" } },
      { "durationMs": 5000, "fit": "cover", "effect": "ken-burns", "transitionOut": "fade", "caption": { "style": "default", "position": "bottom" } },
      { "durationMs": 5000, "fit": "cover", "effect": "ken-burns", "transitionOut": "fade", "caption": { "style": "default", "position": "bottom" } },
      { "durationMs": 5000, "fit": "cover", "effect": "ken-burns", "transitionOut": "fade", "caption": { "style": "default", "position": "bottom" } }
    ]
  }$json$::jsonb,
  '{"type":"object","properties":{}}'::jsonb
),
(
  'before-after',
  'Antes e depois',
  'Transformações e resultados — comparação visual com rótulos "Antes"/"Depois".',
  'transformacao',
  'before-after',
  $json${
    "canvas": { "width": 1080, "height": 1920, "fps": 30, "backgroundColor": "#000000" },
    "audio": { "musicVolume": 0.4, "voiceoverVolume": 1, "originalAudioVolume": 0, "duckOriginalAudio": false },
    "branding": { "watermarkEnabled": false },
    "sceneDefaults": [
      { "durationMs": 4000, "fit": "cover", "effect": "none", "transitionOut": "slide-left" },
      { "durationMs": 4000, "fit": "cover", "effect": "none", "transitionOut": "fade" }
    ]
  }$json$::jsonb,
  $json${
    "type": "object",
    "properties": {
      "beforeSceneIds": { "type": "array", "items": { "type": "string" }, "description": "IDs das cenas marcadas como Antes" },
      "afterSceneIds": { "type": "array", "items": { "type": "string" }, "description": "IDs das cenas marcadas como Depois" }
    }
  }$json$::jsonb
),
(
  'social-proof',
  'Case / prova social',
  'Depoimentos e resultados de cliente — problema, ação, resultado, com badge de resultado opcional.',
  'prova-social',
  'social-proof',
  $json${
    "canvas": { "width": 1080, "height": 1920, "fps": 30, "backgroundColor": "#000000" },
    "audio": { "musicVolume": 0.35, "voiceoverVolume": 1, "originalAudioVolume": 0.2, "duckOriginalAudio": true },
    "branding": { "watermarkEnabled": false },
    "sceneDefaults": [
      { "durationMs": 4000, "fit": "cover", "effect": "zoom-in", "transitionOut": "fade", "caption": { "style": "minimal", "position": "bottom" } },
      { "durationMs": 4000, "fit": "cover", "effect": "zoom-in", "transitionOut": "fade", "caption": { "style": "minimal", "position": "bottom" } },
      { "durationMs": 4000, "fit": "cover", "effect": "zoom-in", "transitionOut": "fade", "caption": { "style": "minimal", "position": "bottom" } }
    ]
  }$json$::jsonb,
  $json${
    "type": "object",
    "properties": {
      "resultBadgeText": { "type": "string", "maxLength": 60, "description": "Texto do selo de resultado, ex: +240% de vendas" }
    }
  }$json$::jsonb
),
(
  'product-showcase',
  'Produto / serviço',
  'Demonstração de produto ou oferta — dor inicial, demonstração, benefícios, CTA.',
  'produto',
  'product-showcase',
  $json${
    "canvas": { "width": 1080, "height": 1920, "fps": 30, "backgroundColor": "#000000" },
    "audio": { "musicVolume": 0.4, "voiceoverVolume": 1, "originalAudioVolume": 0, "duckOriginalAudio": false },
    "branding": { "watermarkEnabled": false },
    "sceneDefaults": [
      { "durationMs": 4000, "fit": "cover", "effect": "pan-left", "transitionOut": "fade" },
      { "durationMs": 4000, "fit": "cover", "effect": "pan-right", "transitionOut": "fade" },
      { "durationMs": 4000, "fit": "cover", "effect": "zoom-in", "transitionOut": "fade" },
      { "durationMs": 4000, "fit": "cover", "effect": "none", "transitionOut": "cut" }
    ]
  }$json$::jsonb,
  $json${
    "type": "object",
    "properties": {
      "priceLabel": { "type": "string", "maxLength": 40, "description": "Texto do sticker de preço/oferta" }
    }
  }$json$::jsonb
)
on conflict (key) do nothing;
