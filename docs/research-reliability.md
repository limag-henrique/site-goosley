# Correção de disponibilidade e salvamento — 15/11/2026

Escopo autorizado: restabelecer leitura e salvamento no computador e no celular, preservar os dados válidos e investigar falhas relacionadas. Diagnóstico principal: `wrangler tail` registrou `exceededCpu`, `Worker exceeded CPU time limit`, HTTP 503 e limite de 10 ms. A interface tentava interpretar HTML como JSON. O serviço local consumiu 46–79 ms de CPU por consulta com o catálogo real.

Critérios de aceite:

- Consultar os oito percursos, letras e pareceres sem recalcular o catálogo congelado por requisição.
- Preservar os fingerprints existentes, atribuições, chaves, letras, escores e histórico imutável. Nenhuma migração destrutiva.
- Informar indisponibilidade temporária sem expor erro de parsing; repetir somente leituras seguras.
- Manter acesso e salvamento livres, sem senha ou chave, conforme decisão posterior explícita do responsável. Identificação por nome autodeclarado; preservar os hashes legados sem exigir a credencial antiga.
- Preservar o formulário e um rascunho local quando o envio falhar; confirmar salvamento somente após resposta do servidor.
- Permitir escritas simultâneas de pessoas diferentes e rejeitar alterações concorrentes no mesmo percurso.
- Explicar campos pendentes e impedir envio incompleto sem silêncio.

Fronteiras de teste: contrato público `PortalService`, transporte HTTP do cliente, armazenamento de credenciais/rascunhos e fluxo no navegador com dados isolados. Manter os testes existentes de preservação histórica, fechamento, exposição à IA e exportação. Validar tipos, suíte geral, build e Graphify; distinguir falhas preexistentes e limites de produção.

Decisões: gerar as assinaturas do snapshot no build com o mesmo serviço que verifica o histórico; o servidor publicado usa essas assinaturas e índices por ID. Leituras continuam consultando os eventos atuais. Não guardar respostas do banco nem chaves privadas em cache compartilhado. Não repetir automaticamente POST após resposta ambígua. A exigência de chave e sua interface foram removidas; nenhuma chave nova é gerada ou enviada. A identificação continua autodeclarada.

Usabilidade: avisos de acesso antes do trabalho e identificação de campos pendentes seguem prevenção de erros e recuperação (Nielsen, 1994, heurísticas 5 e 9); estado de envio e confirmação seguem visibilidade do estado (heurística 1) e feedback causal do apple-design. Preservar identidade visual e controles acessíveis existentes.

Backup remoto concluído em pasta privada ignorada pelo Git, com SHA-256. Testes de escrita somente em armazenamento isolado. A auditoria SQL de produção retornou zero linhas escritas e confirmou os gatilhos de bloqueio de UPDATE/DELETE.


## Resultado publicado

A API musical usa o Worker diretamente, compartilhando o mesmo serviço e contrato HTTP com o desenvolvimento. O catálogo não é duplicado no bundle Next de produção. O build verifica os bytes exatos do corpus original e as assinaturas históricas antes de gerar o snapshot; leituras verificam os eventos atuais. Documentação do ponto de entrada: https://opennext.js.org/cloudflare/howtos/custom-worker.

A primeira publicação restaurou a disponibilidade; as seguintes concluíram a redução de CPU, a expansão autorizada e a nova rodada. Versão final: `60c51a2e-8ae7-4400-960f-4896f5c67a12`. Bundle comprimido: 2.173,84 KiB. Consultas aquecidas observadas em aproximadamente 4–10 ms de CPU, sem erro 1102 nas rodadas de verificação. Monitoramento não equivale a garantia de disponibilidade futura.

48 testes TypeScript musicais e sete Python aprovados; typecheck e build OpenNext aprovados. Suíte geral: 80 aprovados e as mesmas seis falhas preexistentes nas APIs faciais desativadas (HTTP 410). Arquivos novos de implementação sem erros ESLint; portal mantém três ocorrências da regra set-state-in-effect que já incidia nos efeitos existentes. Graphify atualizado localmente.

Navegador isolado: erro HTML no envio, texto preservado, rascunho recuperado após recarga, salvamento confirmado, reabertura em outro dispositivo sem chave e ausência de overflow em 390px. Navegador publicado: Gabriela/Geovana, letras autorizadas, pareceres históricos, acesso sem chave e celular sem erro JavaScript. Duas passagens pelos oito percursos e detalhes: 34 respostas JSON válidas, sem gravar avaliações de teste em produção.

Banco remoto: 122 letras novas importadas por INSERT idempotente, total 3.503; todos os 122 hashes recalculados sem divergência. Os 56 eventos/última sequência 56 permaneceram preservados. Backup completo anterior à importação validado por SHA-256 em pasta privada ignorada. Corpus e manifesto originais permanecem intactos. Nenhum commit ou troca de branch.

A nova rodada e seus limites científicos estão em research-validation-phase.md e research-validation-method.md. A seleção ativa é research-validation-selection.json; as instruções históricas de chave, divulgação após um único save e dois percursos não se aplicam à rodada atual.
