# Ponti: verificação, validação e testes

Versão 1.0, 01/12/2026. Este documento reúne como a Ponti foi testada: o plano de testes (cenários e resultados esperados), os testes automatizados, a validação dos fluxos principais, a validação com usuários e o registro de falhas encontradas e corrigidas.

Legenda dos resultados: ✅ passou | ⚠️ a fazer ou a conferir | ❌ falhou (com a correção descrita na seção 6)

## 1. Como a Ponti é testada

| Camada | Ferramenta | Quando roda |
|---|---|---|
| Backend (API, regras de negócio, segurança, banco) | JUnit 5 + Spring Boot Test + MockMvc, banco H2 em memória | No PC antes de cada commit (`mvn verify`) e no CI do GitHub a cada PR |
| Frontend (regras das telas, validações, utilitários) | Jasmine + Karma | No PC antes de cada commit (`npm test`) e no CI do GitHub a cada PR |
| Build do frontend | Angular CLI | No CI a cada PR (`ng build`) e no deploy da Vercel |
| Telas e fluxos | Teste manual pela equipe, no PC e em produção | A cada funcionalidade nova ou correção |
| Produção | Teste manual no site real (Vercel + Render + Supabase) | Depois de cada deploy importante |

**Regra da equipe:** toda função nova ou correção no backend vem com teste. Um PR só entra na `main` com o CI verde (workflows `backend.yml` e `frontend.yml` em `.github/workflows/`).

**Números em 01/12/2026:**
- Backend: 434 testes, 0 falhas, em 45 arquivos de teste.
- Frontend: 244 testes, 0 falhas, em 27 arquivos de teste.

## 2. Plano de testes: cenários e resultados esperados

Cada cenário diz o que foi testado, o que deveria acontecer e como foi conferido. "Auto" é teste automatizado (o nome do arquivo está entre parênteses) e "Manual" é teste feito por uma pessoa nas telas.

### 2.1 Cadastro, login e perfil

| ID | Cenário | Resultado esperado | Como | Resultado |
|---|---|---|---|---|
| CAD-01 | Startup se cadastra com dados válidos | Conta criada (201), perfil gravado, senha guardada só como hash BCrypt | Auto (AuthControllerTest) | ✅ |
| CAD-02 | Mentor se cadastra com dados válidos, inclusive 0 anos de experiência | Conta criada (201) | Auto (AuthControllerTest) | ✅ |
| CAD-03 | Cadastro com campo obrigatório vazio ou inválido | 400 com o campo apontado e nada gravado | Auto (AuthControllerTest) | ✅ |
| CAD-04 | Cadastro com e-mail já usado, mesmo em outro tipo de conta | 409 | Auto (AuthControllerTest) | ✅ |
| CAD-05 | Cadastro sem aceitar os termos ou com versão antiga dos termos | 400 e nenhuma conta criada | Auto (LgpdTest) | ✅ |
| CAD-06 | UF inválida no cadastro ou na edição | 400 | Auto (LocalizacaoTest) | ✅ |
| CAD-07 | Startup se cadastra com cidade, UF, site e vídeo pitch | Tudo aparece no perfil | Manual (30/11) | ✅ |
| LOG-01 | Login com senha certa | 200 com token JWT | Auto (LoginTest) | ✅ |
| LOG-02 | 5 senhas erradas na mesma conta em 15 minutos | Login pausado (429), mesmo com a senha certa; cada erro registrado na auditoria sem a senha | Auto (LimiteLoginTest) | ✅ |
| LOG-03 | E-mail que não existe | Sempre 401 com a mesma mensagem (não revela se a conta existe) | Auto (LimiteLoginTest) | ✅ |
| PER-01 | Enviar foto PNG, JPG ou WEBP de até 2 MB | Foto aparece no perfil | Auto (FotoTest) e Manual em produção (30/11) | ✅ |
| PER-02 | Enviar arquivo que não é imagem (mesmo com nome .png) ou acima de 2 MB | 400 | Auto (FotoTest, FotoPerfilServiceTest) | ✅ |
| PER-03 | Editar perfil e sair sem clicar em Salvar | Nada é gravado; botão Cancelar descarta tudo | Manual (01/12, reteste) | ✅ |
| PER-04 | Uma pessoa tenta mudar o perfil ou a foto de outra | 403 | Auto (SegurancaTest, FotoTest, LocalizacaoTest) | ✅ |

### 2.2 Busca e filtros

| ID | Cenário | Resultado esperado | Como | Resultado |
|---|---|---|---|---|
| BUS-01 | Startup logada abre Encontrar Mentores | Lista de mentores com a % de compatibilidade de cada um | Manual em produção (26/11) | ✅ |
| BUS-02 | Busca pela barra de cima + Enter | Vai para a lista de mentores (startup) ou de startups (mentor) | Auto (acesso.spec) e Manual (01/12) | ✅ |
| BUS-03 | Limpar a busca | Tira o texto e os filtros e mantém a ordenação | Auto (busca.service.spec) | ✅ |
| BUS-04 | Ordenar por "Recomendados" e por "Mais compatíveis" | "Mais compatíveis" mostra as % em ordem decrescente (Henrique 80% antes de Rafael 70%) | Manual (01/12) | ✅ |
| BUS-05 | Abrir o filtro "Ordenar" nas duas buscas | Cada opção aparece uma vez só | Manual (01/12) | ⚠️ falhou, foi corrigido, reteste a fazer |
| BUS-06 | Filtrar mentores por Estado | Só aparecem mentores daquela UF | Manual | ⚠️ a fazer |
| BUS-07 | Filtrar mentores por faixa de preço e "cabe no orçamento" | Só aparecem mentores dentro da faixa | Manual | ⚠️ a fazer |
| BUS-08 | Mentor busca startups | Lista de startups ordenada pela compatibilidade | Auto (MatchTest) | ✅ |
| BUS-09 | Perfil bloqueado aberto pelo endereço direto | 404 | Auto (AdminTest) | ✅ |

### 2.3 Matchmaking (compatibilidade)

A regra: temas valem 60, setor 20, estágio 10 e valor 10. Estágio e valor só contam se houver tema em comum, e o critério que a pessoa não preencheu sai da conta. Cada caso abaixo foi calculado à mão e conferido por teste automatizado.

| ID | Cenário | Resultado esperado | Como | Resultado |
|---|---|---|---|---|
| MAT-01 | SaúdeAgora x mentores | Patrícia 100%, Roberto 67%, Juliana 56%, Fernanda 50%, Henrique 0%; a fase desempata Roberto e Juliana | Auto (CasosDeMatchTest) | ✅ |
| MAT-02 | Marés Limpas x Lucas, nos dois sentidos | Lucas 100% para a startup, e a startup no topo da lista do Lucas | Auto (CasosDeMatchTest) | ✅ |
| MAT-03 | PetCare, sem mentor perfeito | Juliana 70% é a maior; ninguém com 100% (não inventa match) | Auto (CasosDeMatchTest) | ✅ |
| MAT-04 | FinFácil: temas x setor | Henrique 80% (cobre os temas) acima de Rafael 70% (só conhece o setor) | Auto (CasosDeMatchTest) | ✅ |
| MAT-05 | FinFácil x Camila, só o setor em comum | 25%, com o motivo "Não atua nos temas que você escolheu" | Auto (CasosDeMatchTest) | ✅ |
| MAT-06 | Sem tema em comum, mas fase e valor batem | Estágio e valor não entram na conta | Auto (MatchServiceTest) | ✅ |
| MAT-07 | Mentor sem fases ou startup sem orçamento | Critério sai da conta e a nota é recalculada sobre os pesos que sobram | Auto (MatchServiceTest) | ✅ |
| MAT-08 | Mentor salva a fase "Validação" no perfil | A startup em Validação vê esse mentor com o motivo "Acompanha startups em Validação" | Auto (MatchTest) | ✅ |
| MAT-09 | Card do mentor | Mostra a % e os motivos escritos | Manual em produção (26/11 e 30/11) | ✅ |
| MAT-10 | Ranking "Recomendados" | Compatibilidade com o maior peso, mais agenda, avaliações e atividade | Auto (RankingMentoresTest) | ✅ |

### 2.4 Interesse e conexão (convites)

| ID | Cenário | Resultado esperado | Como | Resultado |
|---|---|---|---|---|
| CON-01 | Startup pede mentoria a um mentor | Pedido aparece para os dois lados | Auto (ConviteNosDoisSentidosTest) | ✅ |
| CON-02 | Mentor sugere mentoria a uma startup | Sugestão aparece para os dois lados | Auto (ConviteNosDoisSentidosTest) e Manual (30/11) | ✅ |
| CON-03 | Quem recebeu aceita ou recusa | Status muda para aceito ou recusado | Auto e Manual (30/11) | ✅ |
| CON-04 | Quem enviou cancela um convite pendente | Convite cancelado | Auto (CancelarConviteTest) | ✅ |
| CON-05 | Segundo convite para o mesmo par, em qualquer sentido | 409; o app avisa que o convite já foi feito | Auto e Manual (30/11) | ✅ |
| CON-06 | Alguém envia convite em nome de outra pessoa ou responde convite que não recebeu | 403 | Auto (SegurancaTest) | ✅ |
| CON-07 | Startup aceita e agenda a sessão | Pedido aceito e sessão agendada | Manual (30/11) | ✅ |

### 2.5 Agenda, pagamento e acompanhamento

| ID | Cenário | Resultado esperado | Como | Resultado |
|---|---|---|---|---|
| AGE-01 | Agendar, confirmar, recusar e cancelar uma sessão | Status correto em cada passo | Auto (AgendaTest) | ✅ |
| AGE-02 | Pagamento com cartão inválido (número, validade vencida ou CVV incompleto) | Aviso na tela; o backend recusa (400 ou 422) | Auto (PagamentoTest, cartao.utils.spec) e Manual (01/12) | ✅ |
| AGE-03 | Pagamento por Pix | Código Pix gerado no formato correto | Auto (PixBrCodeTest) | ✅ |
| AGE-04 | Avaliar uma mentoria realizada | Nota gravada e média do mentor atualizada | Auto (AvaliacaoTest) | ✅ |
| ACO-01 | Mentor propõe acompanhamento sem mentoria realizada | 409 com a explicação | Auto (AcompanhamentoPropostaTest) | ✅ |
| ACO-02 | Fluxo completo: entrega, devolução com feedback, reenvio e aprovação | Estados corretos em cada passo | Auto (AtividadeTest) | ✅ |
| ACO-03 | Anexo com extensão proibida ou executável renomeado para .pdf | 400 | Auto (AnexoTest) | ✅ |
| ACO-04 | Quem não participa tenta ver o acompanhamento | 404 (não revela que existe) | Auto (AcompanhamentoPropostaTest) | ✅ |

### 2.6 Painéis e área administrativa

| ID | Cenário | Resultado esperado | Como | Resultado |
|---|---|---|---|---|
| DAS-01 | Startup e mentor abrem a tela Início | Cada um vê só os próprios números (a rota usa o token, não recebe id) | Auto (PainelTest) e Manual (01/12) | ✅ |
| DAS-02 | Conta nova sem atividade | Tudo zero, sem erro | Auto (PainelTest) | ✅ |
| DAS-03 | Admin abre o painel | Funil, faixas do match, oferta x demanda, saúde e contas que precisam de atenção, com números conferidos à mão | Auto (DashboardTest) | ✅ |
| DAS-04 | Admin bloqueia e desbloqueia um usuário | O token cai na hora e a ação vai para a auditoria | Auto (AdminTest) | ✅ |
| DAS-05 | Startup ou mentor tenta usar rotas de admin | 403 | Auto (AdminTest, PainelTest) | ✅ |

### 2.7 LGPD e segurança

| ID | Cenário | Resultado esperado | Como | Resultado |
|---|---|---|---|---|
| LGP-01 | Baixar meus dados | Arquivo JSON só com os dados da própria pessoa, sem o hash da senha; download registrado | Auto (LgpdTest) | ✅ |
| LGP-02 | Excluir a conta | Apaga tudo, inclusive acompanhamentos, arquivos e foto; registro com e-mail mascarado | Auto (LgpdTest, AtividadeTest, AnexoTest) | ✅ |
| LGP-03 | Conta antiga sem aceite faz login | O site pede o aceite dos termos | Auto (LgpdTest) | ✅ |
| LGP-04 | WhatsApp de quem não autorizou | Não aparece para ninguém | Auto (WhatsappPrivadoTest) | ✅ |
| LGP-05 | Erro de banco com dado repetido (ex.: e-mail) | O log mostra só a regra quebrada, nunca o dado | Auto (LogSemDadosPessoaisTest) | ✅ |
| LGP-06 | Telas de LGPD e limite de login em produção | Igual aos testes automáticos | Manual em produção | ⚠️ a fazer |

### 2.8 PWA (app instalável)

| ID | Cenário | Resultado esperado | Como | Resultado |
|---|---|---|---|---|
| PWA-01 | Build de produção | Gera o service worker e o manifest | Manual (01/12) | ✅ |
| PWA-02 | Instalar no PC e no celular | Abre como app, com o ícone da Ponti | Manual na prévia da Vercel (01/12) | ✅ |
| PWA-03 | Cache do aparelho | Guarda só o site, nunca respostas da API (LGPD) | Manual (Cache storage, 01/12) | ✅ |
| PWA-04 | Instalar pelo link oficial e fazer login no app instalado | Login funciona | Manual em produção | ⚠️ a fazer |

## 3. Validação dos fluxos principais

| Fluxo | Situação |
|---|---|
| Cadastro | ✅ Validado por testes automáticos (CAD-01 a CAD-06) e manuais (CAD-07) |
| Busca | ⚠️ Lista, ordenação e busca pela barra validadas; filtros de Estado e preço ainda sem teste manual registrado (BUS-06 e BUS-07) |
| Matchmaking | ✅ 5 casos calculados à mão e conferidos por teste (MAT-01 a MAT-05), mais as regras de estágio e valor |
| Conexão | ✅ Convite nos dois sentidos, aceite, recusa, cancelamento e convite único por par |
| Fluxo completo em produção (cadastro, busca, match, convite, aceite e agendamento) | ⚠️ A fazer numa passada única no site real |

## 4. Validação com usuários

**Descoberta (antes de construir).** A equipe entrevistou pessoas de startups no estilo Mom Test. O principal achado foi que mentores e investidores costumam ser encontrados por acaso, por networking, mentorias e editais, e não por uma busca ativa. Isso mudou o produto: o foco passou a ser startups em ideação e validação conectadas a mentores, com convite nos dois sentidos.

**Avaliações do professor orientador.** As duas avaliações funcionaram como validação externa e geraram mudanças:

| Data | O que foi apontado | O que mudou |
|---|---|---|
| 22/10 | O mentor não conseguia ver as startups | Busca de startups para o mentor e convite nos dois sentidos |
| 22/10 | O preço só aparecia depois do aceite | Preço da sessão visível no perfil e na busca, com filtro por faixa |
| 29/10 | Não havia um match real; a área de atuação era texto livre | Temas de uma lista fechada e compatibilidade de 0 a 100% com motivos escritos |

**Teste com usuários reais (beta).** Em 30/11, um convite foi enviado por WhatsApp com uma tarefa: criar conta como startup, achar um mentor, agendar, sair e entrar de novo. As perguntas eram o que foi fácil, onde travou e uma nota de 0 a 10. Até 01/12 não houve respostas.

⚠️ A fazer: teste rápido com 2 ou 3 pessoas de fora do grupo (cerca de 10 minutos cada), anotando onde a pessoa travou e a nota de 0 a 10. Os resultados entram nesta seção, com o número real de participantes.

## 5. Avaliação de usabilidade

Baseada nos testes manuais da equipe, no Lighthouse e nos achados do teste geral de 01/12.

| Item | Resultado |
|---|---|
| Lighthouse (prévia, sem login) | Acessibilidade 96, Boas práticas 96, Performance 60, SEO 58 |
| Responsividade | Tela Início testada no celular (cartões em 2 colunas, gráfico sem quebrar); app instalado no celular |
| Problemas de uso achados e corrigidos | Editar perfil salvava sem clicar em Salvar; campos do cartão sem limite; site longo quebrando o perfil; foto quebrada sem aviso; opção repetida no filtro "Ordenar" (ver seção 6) |
| Pontos a melhorar | Performance e SEO no Lighthouse; o separador "·" ainda aparece em algumas telas |

## 6. Registro de falhas e correções

| # | Data | Quem achou | Falha | Correção | Reteste |
|---|---|---|---|---|---|
| 1 | 30/11 | Colega da equipe | O campo de foto só aceitava link; links que não eram imagem deixavam a imagem quebrada, sem aviso | Envio de foto pelo computador (PNG, JPG ou WEBP, até 2 MB) e iniciais quando a imagem não abre | ✅ PC e produção |
| 2 | 30/11 | Vinícius | Cadastro da startup incompleto; o site salvo nunca aparecia no perfil | Cadastro pede cidade, UF, site e pitch; site aparece no perfil | ✅ |
| 3 | 30/11 | Revisão do Claude | Mentor sem localização, e o enunciado pede filtro por localização | Cidade, UF e cargo no mentor; filtro "Estado" nas duas buscas; UF validada no servidor | ✅ |
| 4 | 30/11 | Vinícius | Com o link `https://teste`, a imagem quebrada ainda aparecia na barra do topo e nos cards | Círculo padrão na barra e iniciais nos cards | ✅ |
| 5 | 30/11 | CI do GitHub e Vercel | PR #54: o merge deixou marcas de conflito nos perfis e o build quebrou | Arquivos refeitos a partir da versão do colega | ✅ CI verde |
| 6 | 30/11 | CI do GitHub e Vercel | PR #55: o template usava um método `private` e o build quebrou | Método trocado para `protected` | ✅ CI verde |
| 7 | 01/12 | Vinícius | Editar perfil gravava foto e certificações sem clicar em Salvar; não havia Cancelar | Tudo fica pendente até Salvar; botão Cancelar descarta | ✅ |
| 8 | 01/12 | Vinícius | Campos do cartão aceitavam texto além do limite e não avisavam validade vencida | Limite nos campos e avisos de validade e CVV | ✅ |
| 9 | 01/12 | Vinícius | Site muito longo quebrava o layout do perfil da startup | Site aparece curto, com o link completo no clique | ✅ |
| 10 | 01/12 | Vinícius, ao rodar `npm start` | A tela Início não compilava (erro NG5002), embora os testes de unidade tivessem passado | Ajuste no `@if` do template | ✅ |
| 11 | 01/12 | Revisão da governança | Não havia limite de tentativas de login | 5 erros em 15 minutos pausam o login (429), com registro na auditoria | ✅ |
| 12 | 01/12 | Revisão da governança | O log de erro de banco podia mostrar um e-mail | O log guarda só o nome da regra | ✅ |
| 13 | 01/12 | Revisão da governança | Perfis bloqueados abriam pelo endereço direto | Agora respondem 404 | ✅ |
| 14 | 01/12 | Revisão do matchmaking | A ordem padrão se chamava "Mais compatíveis", mas mostrava o ranking completo | "Recomendados" e "Mais compatíveis" separados | ✅ |
| 15 | 01/12 | Vinícius | "Recomendados" aparecia duas vezes no filtro "Ordenar" | Opção repetida removida da lista | ⚠️ reteste a fazer |
| 16 | 28/11 | Revisão da LGPD | Uma regra antiga do PostgreSQL recusaria as ações novas da auditoria em produção | Classe que remove a regra antiga ao subir a API | ✅ |

## 7. Pendências antes da apresentação

- Reteste do filtro "Ordenar" nas duas buscas (BUS-05 e falha 15).
- Teste manual dos filtros de Estado e preço (BUS-06 e BUS-07).
- Fluxo completo em produção, numa passada só (seção 3).
- Telas de LGPD, limite de login e PWA instalado em produção (LGP-06 e PWA-04).
- Teste com 2 ou 3 usuários de fora do grupo (seção 4).
- Prints das evidências: CI verde no GitHub Actions, PWA instalado e Cache storage.