# Expansão aditiva para top 10 — 15/11/2026

Atualização: o responsável autorizou uma fase comum; desenho, pareamento e limites estão em [research-validation-phase.md](research-validation-phase.md). A preparação abaixo documenta a expansão das referências que precedeu a seleção.

O usuário pediu que músicas ainda não avaliadas combinem intensidade máxima da IA e intensidade amena, com posição de até décimo lugar no ranking anual de um país. Após identificar a oferta limitada do corpus publicado, autorizou ampliar o corpus antes de substituir a seleção. Músicas com qualquer parecer salvo permanecem protegidas globalmente.

Esta preparação não altera o catálogo original nem o manifesto ativo. A distribuição entre participantes depende da definição de compartilhamento: só há dez músicas máximas elegíveis, portanto oito filas exclusivas de dez máximas não são possíveis com as referências históricas verificadas.

## Fontes e critério

O ranking é `annualChartRank`, calculado por soma de streams observados nos charts Spotify Top 200 regionais da fonte MGD, por país/ano, de 2017 a 13/03/2022. O ano 2022 é parcial. O cálculo usa todas as músicas observadas antes de intersectar com letras e classificações. O campo antigo `rank` é a posição temática do país no artigo; não é a posição musical.

A dimensão é `explicitness` (Explicitude sexual): máxima 3; amena 0 ou 1. Não foram executadas novas classificações nem pedidos a provedores de letras. Os escores vêm do export congelado `research/article/analysis-final/native-id-annotations.csv`, conferido contra `selected-classifications.parquet` e o modelo/taxonomia/prompt declarados no manifesto do artigo.

Os documentos completos foram obtidos por leitura do backup privado `data/backups/docker-recovery-20261007/chart-observatory-current.dump`, sem restaurar ou alterar o banco de origem. O cluster PostgreSQL antigo não correspondia aos documentos do export atual e não foi usado como fonte. O acesso ao Docker não é necessário para reproduzir a preparação.

## Inventário verificado

- 420 posições top 10 país/ano; 291 gravações distintas.
- 192 gravações com classificação histórica e documento autorizado com texto/hash corretos.
- Exclusões finais: 99 sem anotação histórica, 20 da fonte LETRAS suspensa, 37 com intensidade 2, três já avaliadas dentro do top 10. O conjunto global protegido contém 27 gravações avaliadas.
- 132 candidatas elegíveis: dez máximas e 122 amenas.
- Dez candidatas já existem no corpus congelado; 122 gravações são adições novas.

A autorização de pesquisa não foi tratada como prova suficiente da identidade do texto. A preparação também aplica a quarentena documental e a suspensão de fontes de `config/lyrics_identity_quarantine.json`, confere o título nativo contra o título do documento, o vínculo do documento à gravação de origem, a linhagem ID nativo/documento/hash/linha e os 26 escores do snapshot histórico. Não houve divergências entre as 132 candidatas aceitas. A conferência documental automatizada não substitui adjudicação semântica humana da transcrição; a interface mantém a possibilidade de registrar inconsistências.

## Artefatos preparados

- `scripts/prepare-research-top10.py`: gerador reproduzível, somente leitura nas fontes. Recusa sobrescrever saídas existentes e falha se não houver dez máximas e dez amenas verificadas.
- `src/data/research-additions.json`: 122 referências novas sem texto de letras, evidências das 132 candidatas, hashes das fontes, SHA-256 do corpus original e fingerprint histórico.
- `.wrangler/research-top10-additions.sql`: 122 INSERTs privados, idempotentes por documento/hash, com letras UTF-8 em hexadecimal. Nenhum UPDATE, DELETE ou alteração de esquema.
- `docs/research-top10-links.json`: relatório por ID/título/artista/documento/hash/snapshot, sem letras ou credenciais.

O catálogo original deve permanecer congelado. A integração deve compor original + adições e aceitar o fingerprint histórico somente após verificar o hash exato do catálogo original; eventos continuam exigindo correspondência entre ID da gravação, documento e hash da letra. A nova seleção precisa aceitar apenas a transição exata de manifesto e manter autoria, chaves, histórico, expansões e encerramentos aplicáveis. Não importar letras antes de conferir o banco-alvo e o backup; não selecionar novas músicas antes de verificar que seus documentos estão disponíveis no D1. Consultar novamente os pareceres salvos antes da troca para proteger avaliações posteriores ao backup usado na preparação.

## Validação

`python -m unittest discover -s tests -p test_research_top10.py -v`: cinco testes aprovados, cobrindo proteção global, identidade/hash/escores, rejeição de texto divergente e fonte suspensa, limite de ranking e decodificação de COPY.

Em cópia SQLite em memória do backup remoto: 3.381 letras antes da importação; 3.503 após os 122 INSERTs; 3.503 após repetir a mesma importação. Os 56 eventos originais mantiveram exatamente ID/payload; os 122 hashes novos corresponderam aos textos restaurados. SHA-256 do catálogo original inalterado. Nenhuma escrita ou migração foi feita no D1 de produção.


## Integração concluída

O responsável definiu acesso livre sem chave e autorizou usar as máximas disponíveis com músicas amenas. A nova rodada usa 20 gravações comuns, pareadas, em ordens diferentes por avaliador; todas sem exposição histórica registrada à IA. O catálogo original foi composto com as 122 adições e os documentos importados no D1 por INSERTs idempotentes. Auditoria remota confirmou 3.503 letras, 122 hashes novos corretos e os 56 eventos originais preservados. Consulte research-validation-phase.md para a transição do manifesto e research-validation-method.md para as limitações científicas. A seleção intencional de extremos não representa acurácia populacional.
