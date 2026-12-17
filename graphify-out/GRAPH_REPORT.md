# Graph Report - site-goosley  (2026-12-16)

## Corpus Check
- 192 files · ~453,826 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 5, .jsonc 2, .css 2)

## Summary
- 1303 nodes · 2708 edges · 82 communities (65 shown, 17 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 72 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4c83d64c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cloudflare-env.d.ts
- cli.py
- steps
- serve_similarity_app.py
- ArtifactBundle
- scripts
- CriminalidadeFacialClient.tsx
- target_rules.py
- compilerOptions
- index.ts
- package.json
- portal.tsx
- Faixas comerciais do simulador
- Operação do portal
- experiment_runner.py
- CriminalidadeFacialExperience.tsx
- app/layout.tsx
- PortalError
- build_gallery_calibration
- write_json
- compilerOptions
- container_api.py
- bootstrap_ci.py
- decompose_variance
- email.ts
- criminalidadefacial-pwa.test.ts
- criminalidadefacial/page.tsx
- next
- experiment_cache.py
- server.mjs
- framer-motion
- numpy
- next.config.ts
- criminalidadefacial-profile.ts
- AntiScreenshotShield.tsx
- Serviço de similaridade facial do Goosley
- Portal de pesquisa musical
- extractor.py
- export-research-portal.py
- prepare-research-top10.py
- eslint.config.mjs
- CostEstimator.tsx
- postcss.config.mjs
- README.md
- dependencies
- reference-handler.ts
- pathlib
- criminalidadefacial.ts
- Pesquisa musical: cinco percursos exclusivos
- import-research-qwen-round.py
- 1. Company Overview
- people.ts
- json
- pandas
- electronic-signature.test.ts
- select-research-recordings.py
- Seleção musical por popularidade — 30/10/2026
- AdditionsContract
- face-profile-ml
- Expansão aditiva para top 10 — 15/11/2026
- Criminalidade Facial Mobile — Especificação
- Review Focus
- ConsultaForm.tsx
- Consulta de declaração
- research-qwen-d1.mjs
- @opennextjs/cloudflare
- quiz/page.tsx
- react-dom@19.2.4
- galleryData.ts
- score-handler.ts
- research-seven-reviewers.md
- research-portal-api.md
- Método da rodada comum de validação — 15/11/2026
- PortalService
- verify-research-availability.mjs
- lib/research-portal.ts
- Piloto de avaliação musical — 12 gravações
- API de leitura e avaliação
- server/research-portal.ts

## God Nodes (most connected - your core abstractions)
1. `PortalService` - 42 edges
2. `next` - 39 edges
3. `GallerySimilarityScorer` - 31 edges
4. `ArtifactBundle` - 31 edges
5. `PortalError` - 27 edges
6. `CriminalidadeFacialExperience()` - 23 edges
7. `framer-motion` - 23 edges
8. `lucide-react` - 22 edges
9. `react` - 22 edges
10. `scripts` - 22 edges

## Surprising Connections (you probably didn't know these)
- `Validação` --references--> `PortalService`  [INFERRED]
  docs/research-validation-phase.md → src/lib/research-portal.ts
- `Engineering conventions` --references--> `cn()`  [INFERRED]
  AGENTS.md → src/lib/utils.ts
- `Arquitetura` --references--> `getPeopleIndex()`  [INFERRED]
  docs/superpowers/specs/2026-09-29-criminalidade-facial-mobile-design.md → src/server/criminalidadefacial/people.ts
- `Pesquisa musical — inclusão de Elaine Vilela` --references--> `PortalService`  [INFERRED]
  docs/research-eight-reviewers.md → src/lib/research-portal.ts
- `Correção de disponibilidade e salvamento — 15/11/2026` --references--> `PortalService`  [INFERRED]
  docs/research-reliability.md → src/lib/research-portal.ts

## Import Cycles
- None detected.

## Communities (82 total, 17 thin omitted)

### Community 0 - "cloudflare-env.d.ts"
Cohesion: 0.25
Nodes (8): __BaseEnv_ResearchPortalEnv, Cloudflare, Env, GlobalProps, NodeJS, ProcessEnv, ResearchPortalEnv, StringifyValues

### Community 1 - "cli.py"
Cohesion: 0.16
Nodes (17): ScoreCalibrator, add_feature_args(), build_parser(), cmd_audit_fairness(), cmd_calibrate(), cmd_cv_fit(), cmd_demo(), cmd_evaluate() (+9 more)

### Community 2 - "steps"
Cohesion: 0.08
Nodes (24): concurrency, cancel-in-progress, group, if, runs-on, steps, timeout-minutes, CLOUDFLARE_ACCOUNT_ID (+16 more)

### Community 3 - "serve_similarity_app.py"
Cohesion: 0.06
Nodes (19): AppHandler, _clamp(), compose_white_background(), encode_preview_jpeg(), GalleryScoreWeights, GallerySimilarityScorer, find(), union() (+11 more)

### Community 4 - "ArtifactBundle"
Cohesion: 0.12
Nodes (3): ArtifactBundle, BundleValidation, CompletionResult

### Community 5 - "scripts"
Cohesion: 0.09
Nodes (22): scripts, build, build:next, cf-typegen, deploy, dev, facial:worker:test, facial:worker:typecheck (+14 more)

### Community 6 - "CriminalidadeFacialClient.tsx"
Cohesion: 0.13
Nodes (17): AppStep, CriminalidadeFacialClient(), analyze(), applyPhoto(), capturePhoto(), chooseFile(), handleNameSubmit(), handleSelectPerson() (+9 more)

### Community 7 - "target_rules.py"
Cohesion: 0.10
Nodes (18): construct_endogenous_pipeline(), EndogenousProposition, _jaccard(), measure_separability_vs_validity(), PropositionResult, _safe_auc(), SeparabilityValidityResult, central_cluster() (+10 more)

### Community 8 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 9 - "index.ts"
Cohesion: 0.06
Nodes (44): dependencies, @cloudflare/containers@^0.3.7, devDependencies, @cloudflare/workers-types@^5.20260929.1, tsx@^4.20.0, @types/node@^24.0.0, typescript@^5.0.0, wrangler@^4.0.0 (+36 more)

### Community 10 - "package.json"
Cohesion: 0.11
Nodes (26): devDependencies, @emnapi/core@^1.11.2, @emnapi/runtime@^1.11.2, tailwindcss@^4, @tailwindcss/postcss@^4, tsx@^4.22.4, @types/node@^20, @types/nodemailer@^8.0.1 (+18 more)

### Community 11 - "portal.tsx"
Cohesion: 0.09
Nodes (39): metadata, Page(), Action, download(), downloadBlob(), marketNames, Mode, Reply (+31 more)

### Community 12 - "Faixas comerciais do simulador"
Cohesion: 0.40
Nodes (4): Decisões, Faixas comerciais do simulador, Referências públicas consultadas, Verificação

### Community 13 - "Operação do portal"
Cohesion: 0.14
Nodes (14): Ativação no D1 e publicação, Atualização de 30/10/2026 — cinco avaliadores, Backup e recuperação, Chave privada de edição e congelamento do piloto, Download parcial dos pareceres, Oito participantes — 08/11/2026, Operação do portal, Piloto e proteção dos registros (+6 more)

### Community 14 - "experiment_runner.py"
Cohesion: 0.05
Nodes (26): AgglomerativeBackend, build_backend(), ClusteringBackend, FittedClustering, GMMBackend, KMeansBackend, MiniBatchKMeansBackend, run_grouped_cluster_cv() (+18 more)

### Community 15 - "CriminalidadeFacialExperience.tsx"
Cohesion: 0.18
Nodes (16): Ambient(), CriminalidadeFacialDeactivated(), CriminalidadeFacialExperience(), analyze(), choosePhoto(), confirmYear(), selectPerson(), ErrorMessage() (+8 more)

### Community 16 - "app/layout.tsx"
Cohesion: 0.18
Nodes (11): dancingScript, inter, metadata, RootLayout(), CustomCursor(), Footer(), Navbar(), PublicChrome() (+3 more)

### Community 17 - "PortalError"
Cohesion: 0.18
Nodes (10): worker, dynamic, GET(), POST, failure(), GET(), handleResearchRequest(), headers (+2 more)

### Community 19 - "write_json"
Cohesion: 0.14
Nodes (4): ensure_dir(), _json_safe(), l2_normalize(), write_json()

### Community 20 - "compilerOptions"
Cohesion: 0.20
Nodes (9): compilerOptions, lib, module, moduleResolution, skipLibCheck, strict, target, types (+1 more)

### Community 21 - "container_api.py"
Cohesion: 0.12
Nodes (10): create_handler(), do_GET(), do_POST(), _send_json(), create_scorer(), ImageScorer, main(), parse_args() (+2 more)

### Community 22 - "bootstrap_ci.py"
Cohesion: 0.29
Nodes (6): bootstrap_auc(), bootstrap_grouped_fold_metric(), bootstrap_metric(), BootstrapResult, _jaccard(), _metric_function()

### Community 23 - "decompose_variance"
Cohesion: 0.31
Nodes (5): decompose_variance(), _design(), _sse(), VarianceComponent, VarianceDecompositionResult

### Community 25 - "email.ts"
Cohesion: 0.24
Nodes (9): nodemailer@^9.0.3, nodemailer, POST(), EmailInput, getCloudflareEmailBinding(), getEnvVar(), parseEmailFrom(), sendEmail() (+1 more)

### Community 26 - "criminalidadefacial-pwa.test.ts"
Cohesion: 0.45
Nodes (7): manifest(), useImmersiveMode(), exitImmersiveFullscreen(), FullscreenDocument, isImmersiveFullscreen(), isImmersiveFullscreenSupported(), requestImmersiveFullscreen()

### Community 27 - "criminalidadefacial/page.tsx"
Cohesion: 0.21
Nodes (11): POST(), responseHeaders, runtime, POST(), responseHeaders, runtime, CriminalidadeFacialPage(), metadata (+3 more)

### Community 28 - "next"
Cohesion: 0.08
Nodes (11): lucide-react, next, dynamic, metadata, metadata, viewport, Error(), metadata (+3 more)

### Community 30 - "server.mjs"
Cohesion: 0.22
Nodes (7): compression@^1.8.1, compression, app, compress, handle, port, production

### Community 31 - "framer-motion"
Cohesion: 0.15
Nodes (10): framer-motion, react, solutions, countryCodes, Home(), HoverReveal, InfiniteMarquee, Hero() (+2 more)

### Community 32 - "numpy"
Cohesion: 0.15
Nodes (6): audit_group_metrics(), _bootstrap_interval(), _group_columns(), _rates(), cosine_similarity_groups(), binary_metrics()

### Community 33 - "next.config.ts"
Cohesion: 0.33
Nodes (3): csp, facialApiOrigin, nextConfig

### Community 34 - "criminalidadefacial-profile.ts"
Cohesion: 0.18
Nodes (16): Task 1: Fonte server-only e projeção de perfis, buildProfileSections(), cleanLabel(), cleanValue(), familyStartIndex(), maskLastTwoDigits(), parseChunkItems(), ParsedPersonSource (+8 more)

### Community 35 - "AntiScreenshotShield.tsx"
Cohesion: 0.39
Nodes (6): AntiScreenshotShield(), ANTI_SCREENSHOT_MESSAGE, ANTI_SCREENSHOT_WATERMARK_TEXT, attemptWipeClipboard(), isScreenshotKey(), KeyboardEventLike

### Community 37 - "Portal de pesquisa musical"
Cohesion: 0.50
Nodes (3): Fronteiras e aceite, Percurso e linguagem visual, Portal de pesquisa musical

### Community 38 - "extractor.py"
Cohesion: 0.22
Nodes (5): ArcFaceEmbedder, _bbox_area(), FaceEmbedding, read_bgr_image(), select_available_providers()

### Community 40 - "prepare-research-top10.py"
Cohesion: 0.23
Nodes (7): build_additions(), main(), normalize(), protected_ids(), read_dump_rows(), sha256(), unescape_copy()

### Community 42 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^9, eslint-config-next@16.2.6, eslint, eslint-config-next

### Community 43 - "CostEstimator.tsx"
Cohesion: 0.19
Nodes (12): metadata, Precos(), CostEstimator(), currency, EstimatorInner(), formatRange(), formatTime(), solutionLabels (+4 more)

### Community 46 - "dependencies"
Cohesion: 0.18
Nodes (11): dependencies, clsx@^2.1.1, framer-motion@^12.40.0, lenis@^1.3.23, lucide-react@^1.17.0, next@16.2.6, react@19.2.4, tailwind-merge@^3.6.0 (+3 more)

### Community 47 - "reference-handler.ts"
Cohesion: 0.27
Nodes (7): GET, runtime, FetchLike, createReferenceHandler(), jsonError(), ReferenceContext, ReferenceHandlerOptions

### Community 48 - "pathlib"
Cohesion: 0.21
Nodes (3): literal(), split_dataset(), MatchingContract

### Community 49 - "criminalidadefacial.ts"
Cohesion: 0.33
Nodes (10): acceptedPhotoTypes, actionableErrors, errorMessage(), localRequestUrl(), referenceImageUrl(), requestBirthYearChallenge(), scorePhoto(), validatePhoto() (+2 more)

### Community 50 - "Pesquisa musical: cinco percursos exclusivos"
Cohesion: 0.33
Nodes (5): Escopo e critérios de aceite, Limites dos módulos, Pesquisa musical: cinco percursos exclusivos, Resultado e validação — 30/10/2026, Verificação acordada

### Community 51 - "import-research-qwen-round.py"
Cohesion: 0.33
Nodes (6): legacy_counts(), materialize(), sha256(), sql_text(), write_json(), write_text()

### Community 52 - "1. Company Overview"
Cohesion: 0.20
Nodes (9): 1.1 Services Offered, 1.2 Brand Identity, 1.3 Target Market, 1. Company Overview, 2.1 Public Commercial Site, 2. Website Architecture, Engineering conventions, Goosley Digital — Agent Guide (+1 more)

### Community 53 - "people.ts"
Cohesion: 0.33
Nodes (8): getBirthYear(), BirthYearChallenge, BirthYearVerification, findPerson(), getBirthYearChallenge(), orderedChallengeYears(), verifyBirthYear(), GENERATED_PEOPLE

### Community 54 - "json"
Cohesion: 0.20
Nodes (8): main(), main(), best_pair(), build_manifest(), digest_json(), main(), minimum_assignment(), select_common()

### Community 55 - "pandas"
Cohesion: 0.33
Nodes (4): cmd_extract(), _normalize_quality(), read_manifest(), split_mask()

### Community 56 - "electronic-signature.test.ts"
Cohesion: 0.39
Nodes (4): DeclarationPage(), isImmersiveRoute(), declaration, findDeclaration()

### Community 57 - "select-research-recordings.py"
Cohesion: 0.43
Nodes (4): digest(), identity(), main(), choose()

### Community 58 - "Seleção musical por popularidade — 30/10/2026"
Cohesion: 0.50
Nodes (3): Fontes e verificação externa, Primeiro lote de cada avaliador, Seleção musical por popularidade — 30/10/2026

### Community 62 - "Expansão aditiva para top 10 — 15/11/2026"
Cohesion: 0.17
Nodes (10): Artefatos preparados, Expansão aditiva para top 10 — 15/11/2026, Fontes e critério, Integração concluída, Inventário verificado, Validação, Desenho e limites, Fase comum de calibração — 15/11/2026 (+2 more)

### Community 63 - "Criminalidade Facial Mobile — Especificação"
Cohesion: 0.18
Nodes (10): Arquitetura, Criminalidade Facial Mobile — Especificação, Dados do perfil, Estados de erro, Experiência imersiva, Fluxo, Fora de escopo, Objetivo (+2 more)

### Community 64 - "Review Focus"
Cohesion: 0.22
Nodes (8): Criminalidade Facial Mobile Implementation Plan, Global Constraints, Review Focus, Task 2: Rotas de desafio e confirmação, Task 3: ArcFace obrigatório e contêiner inicializável, Task 4: Fluxo móvel, galeria e painéis retráteis, Task 5: Experiência PWA fullscreen, Task 6: Verificação integrada e Graphify

### Community 65 - "ConsultaForm.tsx"
Cohesion: 0.48
Nodes (3): ConsultaForm(), DeclarationNotFound(), SignatureConsultationPage()

### Community 66 - "Consulta de declaração"
Cohesion: 0.33
Nodes (5): Consulta de declaração, Critérios de aceitação e verificação, Escopo acordado, Fora do escopo, Validação realizada

### Community 67 - "research-qwen-d1.mjs"
Cohesion: 0.14
Nodes (15): parseLine(), records, root, slugify(), sourcePath, targetPath, [action,scope='--remote',...extra], execute() (+7 more)

### Community 68 - "@opennextjs/cloudflare"
Cohesion: 0.50
Nodes (3): config, @opennextjs/cloudflare@^1.20.1, @opennextjs/cloudflare

### Community 72 - "score-handler.ts"
Cohesion: 0.15
Nodes (14): POST, runtime, PublicMatch, PublicScoreResponse, createLocalFallbackScore(), fallbackMatches(), hashBytes(), ALLOWED_CONTENT_TYPES (+6 more)

### Community 80 - "Método da rodada comum de validação — 15/11/2026"
Cohesion: 0.50
Nodes (4): Análise planejada e limites, Coleta independente, Desenho definido antes da coleta, Método da rodada comum de validação — 15/11/2026

### Community 82 - "PortalService"
Cohesion: 0.12
Nodes (18): Pesquisa musical — inclusão de Elaine Vilela, main(), main(), blindRecording(), canonicalReviewerName(), correctedAuthors(), hasAiExposure(), latest() (+10 more)

### Community 84 - "lib/research-portal.ts"
Cohesion: 0.09
Nodes (24): release, composeResearchDataset(), HistoricalCampaign, ResearchAdditions, ResearchCandidate, ResearchCatalog, Top10Evidence, Participation (+16 more)

### Community 85 - "Piloto de avaliação musical — 12 gravações"
Cohesion: 0.20
Nodes (10): Chave privada de edição e congelamento do piloto, Consulta opcional antes de preencher — decisão posterior de 22/10/2026, Critérios de aceite, Download comparativo — 23/10/2026, Evidências da simplificação, Fluxo simplificado das avaliadoras — 22/10/2026, Limites, Piloto de avaliação musical — 12 gravações (+2 more)

### Community 86 - "API de leitura e avaliação"
Cohesion: 0.25
Nodes (8): API de leitura e avaliação, Consulta prévia opcional, Contrato atual do piloto, Download parcial dos pareceres, Exportação comparativa durante a coleta, Filtros e ordenação da lista, Persistência e implantação, Ponderação sobre a IA

### Community 92 - "server/research-portal.ts"
Cohesion: 0.16
Nodes (11): EventStore, D1Statement, databaseStore(), ResearchDatabase, verifiedLyrics(), localStore(), localRound(), researchPortal() (+3 more)

## Knowledge Gaps
- **1 isolated node(s):** `face-profile-ml`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 466 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `PortalService` connect `PortalService` to `research-portal-api.md`, `PortalError`, `lib/research-portal.ts`, `server/research-portal.ts`, `Expansão aditiva para top 10 — 15/11/2026`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `PortalService` (e.g. with `Pesquisa musical — inclusão de Elaine Vilela` and `Correção de disponibilidade e salvamento — 15/11/2026`) actually correct?**
  _`PortalService` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `face-profile-ml` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `steps` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `next.config.ts`, `ConsultaForm.tsx`, `quiz/page.tsx`, `score-handler.ts`, `package.json`, `portal.tsx`, `CostEstimator.tsx`, `dependencies`, `app/layout.tsx`, `electronic-signature.test.ts`, `email.ts`, `criminalidadefacial-pwa.test.ts`, `criminalidadefacial/page.tsx`, `server.mjs`, `framer-motion`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `serve_similarity_app.py` be split into smaller, more focused modules?**
  _Cohesion score 0.057902973395931145 - nodes in this community are weakly interconnected._
- **Why does `Correção de disponibilidade e salvamento — 15/11/2026` connect `research-portal-api.md` to `PortalService`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._