> Atualização de 16/11/2026: Hugo (ID 9) integra a rodada; o manifesto ativo é `research-validation-nine.json`. O ranking por quantidade de músicas avaliadas está disponível em Pareceres salvos, inclusive durante o embargo das respostas. Os oito percursos anteriores e seus encerramentos foram preservados. Consulte [inclusão de Hugo](research-nine-reviewers.md).

> Atualização de 15/11/2026: acesso e salvamento livres, sem chave. Oito participantes recebem 20 músicas novas comuns (10 máximas e 10 amenas no top 10 anual), além das atribuições anteriores protegidas. IA, novos pareceres compartilhados e downloads da rodada são liberados após todos encerrarem; o histórico anterior continua consultável. A seleção ativa é `research-validation-selection.json`. Consulte [fase atual](research-validation-phase.md), [método e limites](research-validation-method.md) e [correções verificadas](research-reliability.md). As instruções de chave e divulgação antecipada abaixo são históricas.

> Atualização: o piloto de 12 gravações e a consulta opcional à IA são definidos em [research-pilot.md](research-pilot.md). O embargo global descrito abaixo é histórico e não se aplica à consulta opcional após salvar. Pareceres salvos são compartilhados antes do encerramento.

# API de leitura e avaliação

Endpoint `/api/pesquisa-musical`, sem cache. `GET` padrão: `mode=exploration`.

- Lista: `mode=exploration|blind`, `reviewer=1|2` obrigatório em blind; `search`, `market`, `year`, `language`, `genre`, `page=1`, `pageSize=30` (máximo 100). `theme=dimensionCode` só após encerramento global, em exploração.
- Detalhe: mesmos parâmetros + `id=recordingId`. A lista não inclui letras; detalhe inclui `recording.lyrics` quando autorizado no dataset.
- Comparação: `mode=compare`; exportação JSON: `mode=export`. Ambas retornam 403 antes dos dois encerramentos.

Lista retorna `{state,dimensions,methodology,total,page,pageSize,recordings,filters}`. `filters` tem `markets`, `years`, `languages`, `genres`. Exploração acrescenta `sources`, `annual`, `context`, `predictionsEmbargoed`. `annual` contém somente agregados fixos do artigo com `classified_tracks >= 300`; esses resultados não são recalculados em função da amostra ou dos filtros. Cego nunca recebe annual/context e acrescenta `reviewer,completed`. Detalhe retorna `recording` em vez da lista e, no cego, `review` (último parecer próprio ou null). `state`: `{closedReviewers:[1|2],closed:boolean,assigned:number,rubricVersion:string}`.

`POST` JSON para salvar:

```json
{"action":"save","reviewer":1,"evaluator":"Nome da especialista","recordingId":"id","status":"scored","scores":{"dimensionCode":0},"justification":"Fundamentação"}
```

`status`: `scored`, `missing-lyrics`, `doubt`, `abstain`, `identity-error`. Em `scored` todos os códigos precisam de inteiro 0–3 e a letra deve existir. Nos demais estados, omitir `scores` ou usar valores null; ausência nunca vira zero. Justificativa sempre obrigatória. Opcionais: `recordedLanguage` (texto|null), `identityVerdict` (`confirmed`, `uncertain`, `mismatch` ou null). Dados de versão, identidade documental, hash e horário são gerados no servidor. Salvamentos são novas revisões imutáveis.

Encerrar: `{"action":"close","reviewer":1,"evaluator":"Nome da especialista"}`. Exige um parecer por gravação; bloqueia o percurso. Ambas devem encerrar antes da liberação global. Não existe reabertura pela API.

Erros `{error:string}` com HTTP 400/403/404/409/413/503. A interface deve exibir o erro e preservar texto do formulário. Após 409 de concorrência, atualizar dados antes de tentar novamente.

## Persistência e implantação

Cloudflare: binding D1 `RESEARCH_DB`; aplicar `scripts/research-portal-schema.sql`. Sem binding em produção, falha 503; nunca troca para disco silenciosamente. O binding deve ser privado e compartilhado pelas instâncias. Eventos persistem rubricVersion e fingerprint da amostra/documentos/rubrica; mudanças no corpus bloqueiam a campanha existente. No desenvolvimento local usa `.research-portal-local/events.jsonl`, com trava exclusiva e fsync; excluir este diretório do Git e proteger seus backups. Uma trava residual após interrupção abrupta deve ser removida pelo operador somente após verificar que não há gravação em andamento.

As letras ficam na tabela D1 `research_portal_lyrics`, fora do bundle do Worker. Após criar o schema, importar o SQL privado gerado em `.wrangler/research-portal-lyrics.sql` no mesmo binding (local e remoto conforme o destino). Não publicar nem versionar esse SQL. O dataset empacotado mantém `lyrics:null`, documento/hash e, opcionalmente, `lyricAvailable:true`; esta indicação não substitui a consulta real. Somente o detalhe selecionado consulta texto por documento + hash com `rights_status='RESEARCH_AUTHORIZED'`. Listagens nunca recuperam todas as letras. Salvamento com escores exige texto efetivamente recuperado; ausência de texto retorna erro e permite registrar ausência ou abstenção. Desenvolvimento sem D1 não substitui letras por arquivos locais: com o dataset sem textos, exibe ausência.

Identificação é autodeclarada e vinculada ao slot no primeiro parecer, não autenticação. Conforme decisão do responsável, o portal opera sem autenticação, em regime de confiança, fora do menu público. O link não impõe exclusividade técnica; slots não são contas autenticadas. O embargo global impede descobrir a previsão da amostra via exploração antes dos encerramentos, mas não apaga exposição anterior fora da plataforma.

O schema exporta revisões e divergências (última revisão de cada avaliadora); comparação ordinal só usa campos numéricos disponíveis no AI. Métricas de acurácia e adjudicação final não são inferidas automaticamente.

Validação: `npx tsx --test tests/research-portal.test.ts` (ou o runner TS já instalado no site). Testes cobrem contratos públicos de cegamento, embargo cruzado, encerramento, não conversão de ausências em zero, separação de avaliadoras e congelamento documental.

## Download parcial dos pareceres

Em Avaliação cega, selecione o percurso correto e salve as alterações. Use
**Baixar meus pareceres salvos (JSON)**. Não é necessário encerrar a etapa.
Repita para cada avaliadora para reunir os dois arquivos na coordenação.
Cada exportação contém apenas a avaliadora selecionada, todas as suas revisões,
a versão mais recente de cada parecer, rubrica, documento/hash, justificativa,
idioma e identidade observados. Não inclui letras nem previsões da IA.
O download é somente leitura e não encerra, remove ou substitui avaliações.
Mudanças feitas no formulário ainda não salvas não entram na cópia.

API: `GET /api/pesquisa-musical?mode=review-export&reviewer=1` (ou 2).
O JSON contém `payload` e checksum SHA-256 sobre `JSON.stringify(payload)`
em UTF-8. Verifique sem modificar o original:
`node scripts/verify-research-review-export.mjs caminho/do/arquivo.json`.
O checksum detecta alterações acidentais; guarde cópias datadas fora do banco.
A comparação humano–IA e a exportação de divergências permanecem bloqueadas
até os dois encerramentos.

### Filtros e ordenação da lista

`market` seleciona circulação em qualquer mercado da gravação; não indica nacionalidade. `displayMarket` informa o mercado selecionado, preservando `market` original e `markets` completo. Os filtros de território, ano, idioma, gênero e busca são combinados por interseção. `sort=sample` preserva a amostra; `sort=market` ordena por mercado exibido, título e ID; `sort=title` por título e ID. A ordenação antecede a paginação, cuja página é limitada ao intervalo existente. Nenhuma dessas consultas grava pareceres ou altera o corpus congelado.


## Contrato atual do piloto

- O servidor usa o manifesto `research-pilot.json`; atribuição, fechamento e lista usam 12 músicas, sem reescrever o corpus original. O ranking foi conferido em `D:/PromiscuidadeMusical/research/article/international-atlas.csv`, repositório de origem do artigo; seu SHA-256 está no manifesto.
- `GET ?mode=community[&id=...]` retorna `state`, `dimensions`, `reviews` e identidade das gravações com parecer. Mostra o último parecer de cada avaliadora por música. Não exige chave nem encerramento, não revela hashes de chave nem previsões da IA. Revisões anteriores continuam nos eventos/exportações.
- `POST {action:'save'|'close'|'reveal',reviewer,evaluator,accessKey,...}` exige uma chave privada de pelo menos 32 caracteres. O navegador cria uma chave aleatória por percurso e oferece download privado. A primeira escrita vincula somente seu hash; dados legados sem chave exigem migração administrativa antes de novas escritas.
- `reveal` também exige `recordingId` e parecer anterior; retorna `ai`, `metrics` (dimension/human/ai/delta), `prompt` (template/version/note), `provenance` e `aiRevealed`. Registra a primeira consulta; revisões subsequentes têm `aiExposed=true`. Diferença é humano menos IA, ou null se um dos escores faltar.
- O detalhe cego mantém IA ausente antes da consulta. Depois de uma consulta registrada, retorna também `comparison` e `aiRevealed`, inclusive após atualizar o navegador.
- O fingerprint da seleção é separado do corpus e impede alterações do manifesto após o primeiro evento piloto. Exportação parcial preserva eventos antigos e revisões sem divulgar hashes privados.
- Desenvolvimento sem `ENABLE_OPENNEXT_DEV_PROXY=1` usa diretamente disco local. `RESEARCH_LOCAL_STORE_DIR` permite um diretório isolado de teste. Produção ignora essa variável e exige D1.


## Ponderação sobre a IA

`POST {action:'reflect',reviewer,evaluator,accessKey,recordingId,reviewId,reflection}` registra uma ponderação não vazia de até 6.000 caracteres. Exige parecer salvo e consulta à IA registrada. `reviewId` deve corresponder ao último parecer da avaliadora para evitar salvar um comentário sobre uma comparação desatualizada. A ação é permitida após o encerramento, sem reabrir nem alterar escores ou fundamento.

Eventos `reflect` preservam o ID do parecer, documento/hash, fingerprint da campanha/seleção e exposição à IA. O detalhe `mode=blind` retorna `reflection`; a consulta pública `mode=community` associa `reflectionEvent` ao último parecer, quando existente. Exportações individuais incluem todo o histórico e `latestReflections` do parecer atual. Alterar o parecer produz nova versão: ponderações de versões anteriores permanecem nos eventos exportados, sem ser atribuídas à nova versão por engano.

O cliente das avaliadoras usa somente `blind` e `community`. Agregados e contratos históricos continuam disponíveis no serviço, mas não integram a interface simplificada.


## Consulta prévia opcional

`POST {action:'preview',reviewer,accessKey,recordingId}` consulta a IA antes de preencher a avaliação. Nome, justificativa, situação e escores não são exigidos. A chave aleatória é gerada automaticamente pelo cliente e identifica apenas a consulta; o evento não reserva o percurso nem autoriza edições em nome de uma avaliadora.

A resposta traz `ai`, `metrics`, `prompt` e `provenance`; sem parecer salvo, `human` e `delta` são null. A classificação não desaparece quando o formulário fica sujo. Depois de salvar, a comparação usa os escores salvos e a ponderação segue vinculada ao `reviewId` atual.

Eventos técnicos `preview` guardam somente `viewerKeyHash`, nunca a chave; são idempotentes por navegador, percurso e música. O vínculo de autoria e de chave continua ocorrendo na primeira escrita identificada. `aiExposed` considera uma consulta prévia apenas quando seu hash corresponde à chave do parecer. Exportações individuais incluem somente consultas da chave vinculada e removem todos os hashes privados. O fluxo antigo `reveal` permanece compatível, mas o cliente atual usa `preview` para permitir leitura antes de preencher.


## Exportação comparativa durante a coleta

`GET ?mode=comparison-export&format=csv|json[&reviewer=1|2]` devolve arquivo com Content-Disposition attachment e sem cache. CSV é o formato padrão; formato desconhecido retorna 400. Sem reviewer inclui as duas avaliadoras; com reviewer exporta somente o percurso indicado. Não exige encerramento nem chave de edição, pois os pareceres e classificações já são legíveis publicamente no portal.

O JSON identifica a versão research-comparison-export-v1, momento da exportação, fingerprint do corpus, versão da seleção e dimensões. evaluations contém o último parecer salvo por avaliadora/música, identidade documental, ponderação correspondente ao ID desse parecer e comparação com a IA. history preserva todas as revisões de pareceres e ponderações do recorte. Eventos técnicos de consulta e hashes privados não são incluídos.

O CSV apresenta a comparação lado a lado por dimensão, com valores ausentes vazios, zero preservado e diferença humano menos IA; inclui texto das justificativas/ponderações e metadados. Exportar não grava eventos. O contrato histórico review-export continua sendo a cópia individual sem previsões da IA.
