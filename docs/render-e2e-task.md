# Tarefa em aberto: validar renderização ponta a ponta

**Status:** aberta — smoke de render real isolado executado; a integração E2E com banco, fila, API e storage e seus testes automatizados seguem pendentes.

## Objetivo

Exercitar a pipeline real de renderização (web, armazenamento, fila BullMQ/Redis,
worker, Remotion e FFmpeg) em ambiente isolado, com evidências de sucesso e falha.

## Condições

- Supabase e Redis de desenvolvimento dedicados, nunca serviços de produção.
- Usar apenas mídia sintética gerada para o teste (padrões de cor, animação geométrica,
  tom de áudio), contas fictícias e IDs de teste. Não usar dados ou mídia de terceiros.
- Segredos locais fora do Git, artefatos temporários fora do checkout, logs sem credenciais.
- Verificar previamente as condições de licença do Remotion aplicáveis à execução.

## Critérios de aceite

- [ ] Criar conta/workspace de teste, projeto e mídias sintéticas; validar upload e timeline.
- [ ] Enfileirar render e observar estados persistidos da fila/job, incluindo processamento,
  upload e conclusão; verificar consistência entre API, banco e worker.
- [ ] Confirmar objeto de saída no storage de teste, download autorizado e metadados com
  FFprobe (MP4 reproduzível, 1080 × 1920, 30 fps e duração coerente com a timeline).
- [ ] Simular falha controlada com entrada sintética inválida; verificar estado de falha,
  diagnóstico sanitizado e ausência de saída marcada como completa.
- [ ] Verificar nova tentativa e cancelamento onde suportados, progressão de estados e
  limpeza previsível dos artefatos temporários.
- [ ] Registrar comandos, resultados, logs redigidos e passos reprodutíveis; adicionar testes
  automatizados que cubram os resultados observados.

Não considerar esta tarefa concluída com base no smoke isolado, typecheck ou testes unitários. O smoke não cobre API, banco, fila, upload nem autenticação.
