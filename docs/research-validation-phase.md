> Atualização de 16/11/2026: Hugo (ID 9) integra a rodada; o manifesto ativo é `research-validation-nine.json`. O ranking por quantidade de músicas avaliadas está disponível em Pareceres salvos, inclusive durante o embargo das respostas. Os oito percursos anteriores e seus encerramentos foram preservados. Consulte [inclusão de Hugo](research-nine-reviewers.md).

# Fase comum de calibração — 15/11/2026

Por solicitação do responsável, a nova fase usa vinte músicas em comum para os oito participantes: dez com explicitude sexual máxima histórica e dez amenas. Todas ocupam top 10 anual observado de pelo menos um país e não tinham parecer salvo de qualquer participante no backup de preparação. O acesso continua livre; nomes selecionados são autodeclarados e não comprovam identidade institucional.

O manifesto preparado é `src/data/research-validation-selection.json`, versão `research-shared-top10-validation-v1`. O arquivo original `research-selection.json` permanece intacto; `research-selection-eight.json` preserva exatamente seus bytes. O gerador é `scripts/select-research-validation.py`; as referências e letras autorizadas adicionais são descritas em `research-top10-expansion.md`.

## Desenho e limites

Amostra intencional para calibração e comparação dos mesmos textos por pessoas diferentes, não estimativa de acurácia, prevalência ou desempenho populacional. O enriquecimento por extremos da própria IA condiciona a distribuição das músicas. Concordância entre pessoas também não transforma automaticamente a IA ou a maioria em referência adjudicada.

Há dez máximas elegíveis nas fontes verificadas, todas com circulação top 10 em Chile, República Dominicana ou Panamá, entre 2018 e 2022. Os controles ameno-intensos foram pareados globalmente para manter o país, maximizar o mesmo ano e minimizar a distância de ano/ranking. Incluir outros países somente no estrato ameno criaria confusão entre intensidade e país; não foi usado para aparentar diversidade.

Todos os dez pares têm o mesmo país; oito também têm o mesmo ano. As duas aproximações ficam explícitas: **Mi Gata**, CL/2022 parcial, versus **La Curiosidad**, CL/2020; **Cuaderno**, PA/2019, versus **Hawái**, PA/2020. O conjunto não sustenta conclusões sobre países/idiomas ausentes. O ranking usa streams observados no Spotify Top 200 regional e 2022 termina em 13/03.

A ordem das vinte músicas varia deterministicamente por participante, com SHA-256 de versão/avaliador/ID; não segue nota nem estrato. Escores de IA, perfis de seleção e pares não devem ser expostos nas respostas cegas. A nova fase exige bloquear IA, pareceres dos pares e exportações que permitam deduzir a referência até todos os percursos encerrarem. Dados históricos permanecem preservados e identificados separadamente.

Foram examinados também todos os eventos `preview` e `reveal`, além dos `save`: **zero exposições históricas à IA nas vinte selecionadas**. Se surgir evidência de exposição à IA ou a pareceres humanos antes da avaliação, o registro deve continuar preservado, mas não entrar como julgamento cego independente na análise principal. Isso não comprova ausência de comunicação externa entre participantes; a interpretação depende do protocolo de coleta e posterior adjudicação.

## Preservação e atribuições

O novo manifesto conserva integralmente as 22 atribuições originais de músicas que receberam qualquer parecer global, inclusive quando a avaliação foi de outro participante. Acrescenta as vinte comuns a cada fila, sem uma reserva extensa. Os eventos originais, autoria declarada, credenciais históricas, revisões, exposições e registros de fechamento/expansão não são reescritos. Encerramentos históricos não encerram automaticamente a nova fase.

| Participante | Atribuições preservadas | Vinte comuns | Total atribuído |
|---|---:|---:|---:|
| Henrique Lima | 0 | 20 | 20 |
| Miguel Offerman (Mosov) | 3 | 20 | 23 |
| Grazi | 3 | 20 | 23 |
| Gabriela | 3 | 20 | 23 |
| Geovana | 5 | 20 | 25 |
| Pedro Inácio | 0 | 20 | 20 |
| Rafael Medeiros | 5 | 20 | 25 |
| Elaine Vilela | 3 | 20 | 23 |

Pareceres históricos fora dessas atribuições continuam no armazenamento e precisam permanecer consultáveis pelo autor, pela comunidade histórica e pelas exportações aplicáveis. O usuário removeu a exigência operacional de chave: não apagar seus hashes históricos nem apresentar a remoção como verificação de identidade. Consultar novamente o banco antes de ativar a fase para proteger salvamentos posteriores ao backup.

## Validação

Quatro testes TypeScript verificam as vinte comuns e dez/dez, evidências top 10, proteção global das atribuições, fingerprints exatos, snapshot anterior intacto, pares, oito ordens distintas e bloqueio de mudança silenciosa da fase após um salvamento. Dois testes Python verificam a otimização global do pareamento e a prioridade de país/ano sobre proximidade de posição.

Integração com `PortalService`, catálogo composto e cópia isolada do backup remoto: oito totais atribuídos corretos; vinte letras comuns disponíveis; 27 pareceres mais recentes com IDs, escores e nomes normalizados preservados; os 56 eventos originais mantiveram exatamente payload e hashes de credenciais; nova fase cega ativa. Nenhuma escrita no D1 de produção foi necessária para essas verificações.
