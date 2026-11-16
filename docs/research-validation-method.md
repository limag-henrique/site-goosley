# Método da rodada comum de validação — 15/11/2026

Esta rodada é uma **validação exploratória de concordância e da rubrica**, com seleção intencional de contrastes. Não é uma estimativa representativa da acurácia da IA nas paradas musicais. O responsável determinou acesso livre, sem chave: o nome do participante é autodeclarado e a plataforma não comprova sua identidade.

## Desenho definido antes da coleta

- Nove participantes recebem o mesmo conjunto de 20 gravações ainda não avaliadas: dez com explicitude sexual máxima na classificação histórica da IA e dez amenas, respeitando top 10 anual por país e o período da fonte. Os demais temas continuam avaliados pela rubrica congelada de 26 dimensões.
- As músicas, critérios, IDs, documentos, hashes, escores históricos e versão da rodada ficam congelados. A seleção das amenas deve ser reproduzível e procurar cobertura de mercados/anos possível na oferta elegível, sem alegar representatividade.
- A seleção usa previsões da própria IA. Portanto, o contraste 10/10 não estima prevalência, não cobre adequadamente toda a escala e não autoriza extrapolar desempenho para músicas intermediárias, outros países, anos ou charts. Isto é uma limitação inferida do desenho escolhido, não uma propriedade corrigida por um coeficiente estatístico.
- Preservar separadamente todos os registros anteriores, inclusive revisões, consultas à IA e ponderações. Não renomear esses dados como coleta cega nova.

## Coleta independente

Manter instruções, definições e escala 0–3 iguais durante a rodada. Os participantes devem avaliar individualmente, sem discutir respostas, e registrar abstenção quando não puderem interpretar o idioma. Reprodutibilidade requer manual claro, critérios para escolha dos anotadores e trabalho independente; concordância elevada, isoladamente, não comprova validade das interpretações. [Artstein e Poesio, 2008, seções 3.3 e 5](https://aclanthology.org/J08-4004.pdf).

Para as músicas novas, não divulgar previsões, diferenças humano–IA, respostas de outros participantes, ranking de resultados ou exportações que revelem essas informações antes do encerramento de todos os percursos da rodada. Salvar o próprio parecer não basta para liberar a IA: uma revisão posterior já seria informada pela previsão. Histórico fora da rodada pode permanecer consultável.

Conferir também exposições **anteriores**: eventos `preview` ou `reveal` podem existir sem `save`. Um par participante/música previamente exposto deve ser identificado e separado da análise cega. Não depender da existência atual de chave para reconhecer essa exposição. Esta recomendação é uma aplicação do requisito de independência ao histórico real do portal.

O bloqueio de divulgação não equivale a autenticação. Como qualquer visitante pode selecionar um nome, a independência depende também de instruções e conduta dos participantes; o relatório deve declarar essa limitação, sem alegar autoria verificada.

## Análise planejada e limites

1. Unidade: gravação. Uma matriz de nove pessoas por 20 músicas contém 20 músicas, não 180 músicas independentes. Fixar como registro analisável o último parecer completo antes do encerramento e antes de qualquer divulgação, preservando as revisões anteriores para auditoria.
2. Definir explicitude sexual como dimensão principal desta rodada; tratar as outras 25 como exploratórias. Por dimensão, apresentar contagens por categoria, cobertura, abstenções, concordância exata e tabela de divergências.
3. Para os nove avaliadores e a escala ordinal, usar **alpha de Krippendorff com distância ordinal**, calculado por dimensão. Não substituir abstenção, letra ausente ou resposta inválida por zero. Declarar a distância utilizada e os dados faltantes. Se não houver variação suficiente para calcular o coeficiente, reportar “não estimável”, com as contagens, em vez de inventar zero ou concordância perfeita. Alpha admite múltiplos avaliadores, níveis ordinais e dados incompletos, e avalia uma variável de cada vez. [Krippendorff, 2011/2013, pp. 1–2 e 6–7](https://www.asc.upenn.edu/sites/default/files/2021-03/Computing%20Krippendorff%27s%20Alpha-Reliability.pdf).
4. Relatar incerteza, sem um limiar automático que transforme 20 músicas em “IA validada”. Se forem usados intervalos por reamostragem, reamostrar músicas inteiras, conservando os julgamentos de cada música juntos. Esta é uma decisão de análise decorrente da unidade amostral, ainda sem resultados calculados.
5. Comparar a IA aos julgamentos humanos somente depois da coleta independente. Uma referência humana para acurácia exige adjudicação documentada posterior; a própria previsão da IA não pode ser o padrão de verdade. Divergências e ambiguidades devem permanecer visíveis.

STARD solicita explicitar seleção, categorias, padrão de referência, acesso dos avaliadores ao resultado do teste, dados faltantes e precisão das estimativas. É uma diretriz de estudos diagnósticos clínicos: aqui seus princípios de transparência são usados por analogia, sem alegar conformidade clínica. [Bossuyt et al., STARD 2015, itens 6–18 e 23–26](https://pmc.ncbi.nlm.nih.gov/articles/PMC4623764/).

Não há resultado estatístico desta rodada neste documento. A conferência automatizada de ID, título, artista, documento e hash verifica a cadeia documental; não substitui a leitura humana da adequação da letra à gravação.


Atualização de 16/11/2026: Hugo (ID 9) passou a integrar a mesma rodada, sem alterar as vinte músicas ou os oito percursos anteriores. O ranking público mostra somente contagens de músicas com escores completos e inclui todo o histórico; não revela as respostas retidas. Esta decisão do responsável substitui a ocultação anterior das contagens de participação. Encerramentos já registrados na mesma rodada permanecem válidos.
