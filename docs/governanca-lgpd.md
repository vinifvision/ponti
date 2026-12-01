# Ponti: Governança e LGPD

Documento de Governança e Proteção de Dados da Ponti, plataforma que conecta startups em fase de ideação e validação a mentores. Projeto Integrador do curso de Análise e Desenvolvimento de Sistemas da Faculdade Senac Pernambuco.

- **Versão do documento:** 1.1 (01/12/2026)
- **Versão atual dos Termos de Uso e da Política de Privacidade:** 1.0
- **Contato para assuntos de dados pessoais:** ponti.mentorias@gmail.com
- **Textos para o usuário:** páginas `/termos` e `/privacidade` do site (https://ponti-seven.vercel.app/termos e https://ponti-seven.vercel.app/privacidade)

---

## 1. Objetivo

Mostrar como a Ponti trata dados pessoais de acordo com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018): quais dados coletamos, para quê, com qual base legal, por quanto tempo, quem tem acesso, como protegemos e como a pessoa exerce seus direitos.

## 2. Papéis

| Papel na LGPD | Quem é na Ponti |
|---|---|
| Titular | Representantes de startups e mentores que usam a plataforma |
| Controlador | Equipe do Projeto Integrador Ponti (Faculdade Senac PE) |
| Canal de atendimento ao titular (função de encarregado) | ponti.mentorias@gmail.com |
| Operadores (provedores de nuvem) | Vercel (site), Render (servidor da API), Supabase (banco PostgreSQL e armazenamento de arquivos) |
| Administrador da plataforma | Conta com perfil ADMIN, criada a partir de variáveis de ambiente, sem perfil público |

## 3. Dados coletados, finalidade e base legal

| Dado | Finalidade | Base legal (LGPD) | Quem vê |
|---|---|---|---|
| E-mail e senha (guardada só como hash BCrypt) | Criar a conta e fazer login | Execução de contrato (art. 7º, V) | O próprio titular; o admin vê o e-mail |
| Nome, descrição, área de atuação, temas, cidade, foto, links (site, vídeo, LinkedIn) | Perfil público, busca, cálculo de compatibilidade (match) e ranking | Execução de contrato (art. 7º, V) | Usuários logados |
| Anos de experiência, preço e duração da sessão (mentor) | Mostrar a oferta do mentor e agendar | Execução de contrato (art. 7º, V) | Usuários logados |
| Nível de maturidade e necessidades (startup) | Match com mentores | Execução de contrato (art. 7º, V) | Usuários logados |
| WhatsApp | Contato entre as partes de uma mentoria confirmada | Consentimento (art. 7º, I), revogável em "Editar perfil" | Só a outra parte de mentoria CONFIRMADA, e só se o titular autorizar |
| Convites, mentorias, avaliações, acompanhamentos, atividades, entregas, comentários e anexos | Funcionamento do fluxo de mentoria e acompanhamento | Execução de contrato (art. 7º, V) | As duas partes envolvidas |
| Pagamento simulado: código da transação, bandeira e 4 últimos dígitos do cartão | Comprovante da mentoria | Execução de contrato (art. 7º, V) | As duas partes envolvidas |
| Data de criação da conta e último acesso | Indicadores do painel do admin e ranking de mentores ativos | Legítimo interesse (art. 7º, IX) | Admin (agregado) |
| Versão e data do aceite dos termos | Provar que a pessoa aceitou os termos vigentes | Execução de contrato e exercício regular de direitos (art. 7º, V e VI) | O próprio titular (no download) |
| Registro de auditoria (ação, data, motivo) | Segurança e prova das ações sensíveis | Legítimo interesse e exercício regular de direitos (art. 7º, IX e VI) | Admin; o titular vê o histórico da própria conta no download |

**O que a Ponti não coleta:** número completo do cartão, código de segurança (CVV), CPF, documentos, localização precisa, dados sensíveis (art. 5º, II) e dados de menores de 18 anos.

**Minimização:** as listas e os perfis públicos usam formatos de resposta próprios (DTOs) que não incluem e-mail, WhatsApp nem dados internos. O hash da senha e os campos de controle (bloqueio, aceite, último acesso) são marcados com `@JsonIgnore` e nunca saem nas respostas da API.

## 4. Aceite dos Termos de Uso e da Política de Privacidade

- **No cadastro:** o cadastro de startup e de mentor só é aceito com `aceitouTermos: true` e a versão atual dos termos (`versaoTermos`). A conta guarda a versão e a data do aceite, e o registro de auditoria ganha uma linha `ACEITAR_TERMOS`.
- **Versões:** a versão fica em `Termos.java` (backend) e em `termos.ts` (frontend). Se o texto mudar, a versão sobe nos dois lugares.
- **Aceite pendente:** quem ainda não aceitou a versão atual (contas criadas antes dos termos, como as de demonstração, ou termos que mudaram de versão) recebe `termosPendentes: true` no login. O site mostra uma janela que só fecha com o aceite ou com a saída da conta. O aceite vai para `POST /conta/aceite-termos` e também fica na auditoria.
- **Decisão de projeto:** a API não bloqueia as outras rotas de quem está com o aceite pendente; quem segura esse passo é o site. Isso evita quebrar integrações e testes, e o aceite continua obrigatório para criar conta pela API.

## 5. Direitos do titular (art. 18) e como atendemos

| Direito | Como a pessoa exerce | Onde está no sistema |
|---|---|---|
| Confirmação e acesso aos dados | Botão "Baixar meus dados", em Configurações | `GET /conta/meus-dados` |
| Portabilidade | O mesmo arquivo, em JSON (formato aberto e legível por máquina) | `GET /conta/meus-dados` |
| Correção | Tela "Editar perfil" | `PATCH /startups/{id}` e `PATCH /mentores/{id}` |
| Eliminação | "Excluir conta", em Configurações (confirmação digitando EXCLUIR) | `DELETE /startups/{id}` e `DELETE /mentores/{id}` |
| Revogação do consentimento | Desligar "Mostrar meu WhatsApp" em "Editar perfil" | Campo `compartilharWhatsapp` |
| Informação sobre compartilhamento | Política de Privacidade, seção "Quem vê seus dados" | Página `/privacidade` |
| Pedidos que o app não cobre (ou conta bloqueada) | E-mail ponti.mentorias@gmail.com, com resposta em até 15 dias (art. 19, II) | A mensagem de conta bloqueada mostra esse e-mail |

**O arquivo "Baixar meus dados"** traz: conta (e-mail, tipo, criação, último acesso, aceite dos termos), perfil completo, contato privado, certificações, agenda (mentor), convites, mentorias, avaliações, acompanhamentos (metas, atividades, entregas, comentários e lista de anexos) e o histórico da conta. Fica de fora o que não é dado do titular ou é interno: o hash da senha, o e-mail do admin que fez um bloqueio e o caminho interno dos arquivos no Storage. A resposta vai com `Cache-Control: no-store`, para não ficar cópia em cache, e o perfil é descoberto pelo token (não há id na URL), então ninguém consegue pedir os dados de outra pessoa.

## 6. Retenção e descarte

| Dado | Por quanto tempo |
|---|---|
| Conta, perfil e dados de uso | Enquanto a conta existir |
| Na exclusão da conta | Apagados na hora, numa única transação: perfil, login, convites, mentorias, avaliações, certificações, agenda, acompanhamentos (com atividades, entregas, comentários e metas) e os arquivos anexados no Supabase Storage |
| Registro da exclusão | Até 5 anos, guardando só a ação, a data e o e-mail mascarado (ex.: `c***@agrotech.com`) |
| Demais registros de auditoria | Até 5 anos, para segurança e defesa em caso de disputa (art. 7º, VI) |
| Sessão no navegador (token) | Até sair da conta ou o token vencer (8 horas) |

## 7. Registro de auditoria

A tabela `RegistroAuditoria` é só de inclusão: a API nunca edita nem apaga uma linha. Ações registradas:

| Ação | Quando acontece |
|---|---|
| `BLOQUEAR_USUARIO` / `DESBLOQUEAR_USUARIO` | O admin bloqueia ou desbloqueia uma conta (motivo obrigatório no bloqueio) |
| `ACEITAR_TERMOS` | Aceite no cadastro ou aceite pendente no login (com a versão aceita) |
| `BAIXAR_DADOS` | A pessoa baixa os próprios dados |
| `EXCLUIR_CONTA` | A pessoa exclui a conta (gravado na mesma transação da exclusão, com e-mail mascarado) |
| `LOGIN_FALHOU` | Senha errada no login de uma conta que existe (com o número da tentativa; a senha digitada nunca é gravada). E-mail que não existe não gera linha |

O admin consulta tudo na tela **Registro** do painel. No PostgreSQL de produção, a classe `RegraAuditoriaPostgres` remove ao subir a API a regra CHECK antiga da coluna `acao`, que só aceitava as ações de bloqueio; os valores válidos continuam garantidos pelo enum `AcaoAuditoria`.

## 8. Medidas de segurança que já existem

**Técnicas**
- Senhas com hash BCrypt; a senha nunca é guardada nem devolvida.
- Login com token JWT assinado, que expira em 8 horas. O filtro confere o banco a cada requisição: se a conta foi bloqueada ou excluída, o token para de valer na hora.
- Autorização por dono: toda rota que muda dados confere se quem está logado é dono do perfil (`Acesso.exigirStartup`, `exigirMentor`, `exigirParticipante`); `/admin/**` só para o perfil ADMIN.
- Todas as rotas exigem login, menos: login, cadastro, `/auth/me` (confere o token sozinha), lista de temas, documentação, fotos de perfil (`/fotos/**`, que já aparecem no perfil público) e download de anexos no PC (`/arquivos-locais`, só em desenvolvimento e protegido pela assinatura do link).
- Limite de tentativas de login: 5 senhas erradas na mesma conta em 15 minutos pausam o login dessa conta (resposta 429), mesmo com a senha certa, até a tentativa mais antiga sair da janela. A contagem usa o registro de auditoria, então continua valendo se o servidor reiniciar. Durante a pausa a senha nem é conferida e nenhuma linha nova é gravada.
- HTTPS em todas as pontas (Vercel, Render e Supabase) e CORS liberado só para o endereço do site.
- Arquivos anexados em bucket privado do Supabase Storage, abertos só por links assinados que vencem em 1 hora; limite de 10 MB por arquivo.
- Pagamento simulado: o número completo e o CVV do cartão nunca são gravados; o `toString` dos dados do cartão é mascarado para não ir para logs.
- Logs sem dados pessoais (só contagens, códigos de transação e erros técnicos). Quando o banco recusa um dado repetido, o log guarda só o nome da regra quebrada, nunca o valor (como um e-mail).
- Console do banco H2 desligado em produção.

**Organizacionais**
- Segredos (senha do banco, segredo do JWT, chave do Supabase, credenciais do admin) ficam só nas variáveis de ambiente do Render; nada disso vai para o código nem para o repositório.
- A chave de serviço do Supabase só existe no servidor; o site nunca fala direto com o banco (a Data API do Supabase está desligada).
- Fluxo de mudanças: cada mudança numa branch própria, Pull Request para a `main` e CI no GitHub Actions rodando os testes do backend e do frontend a cada PR.
- Revisão de LGPD do código feita em 27/11/2026, antes desta entrega (seção 11).

## 9. Compartilhamento e transferência internacional

- Dados não são vendidos nem alugados.
- Os operadores (Vercel, Render e Supabase) hospedam a Ponti em servidores nos Estados Unidos (região North Virginia) e só tratam os dados para manter o serviço no ar. A transferência internacional é necessária para executar o serviço contratado pelo titular (art. 33, IX, combinado com o art. 7º, V) e está informada na Política de Privacidade.

## 10. Incidentes de segurança

Se houver um incidente com dados pessoais (vazamento, acesso indevido, perda de dados):

1. **Conter:** trocar na hora os segredos afetados (variáveis do Render e chave do Supabase) e bloquear contas comprometidas pelo painel do admin.
2. **Avaliar:** quais dados e quantas pessoas foram afetadas, usando o registro de auditoria e os logs do Render.
3. **Comunicar:** se houver risco ou dano relevante aos titulares, comunicar a ANPD e as pessoas afetadas em até 3 dias úteis do conhecimento do incidente, como manda a Resolução CD/ANPD nº 15/2024 (art. 48 da LGPD). Prazo em dobro para agentes de pequeno porte (Resolução CD/ANPD nº 2/2022).
4. **Registrar:** guardar o registro do incidente por pelo menos 5 anos.
5. **Corrigir:** corrigir a causa, com teste automatizado que impeça a falha de voltar.

## 11. Revisão de LGPD do código e limitações conhecidas

Antes de implementar esta parte, foi feita uma revisão do backend e do frontend (27/11/2026). Problemas de gravidade alta encontrados e corrigidos nesta entrega:

1. Não havia aceite dos termos nem registro de data e versão: **corrigido** (seção 4).
2. A pessoa não conseguia acessar os próprios dados: **corrigido** ("Baixar meus dados", seção 5).
3. A regra CHECK antiga da coluna `acao` recusaria as novas ações de auditoria no PostgreSQL de produção: **corrigido** (`RegraAuditoriaPostgres`).

Também corrigidos: e-mail completo guardado depois da exclusão (agora mascarado) e falta de canal para contas bloqueadas (o e-mail de contato aparece na mensagem de bloqueio).

Na revisão final de governança (01/12/2026), também foram corrigidos:

4. Não havia limite de tentativas de login nem registro de senhas erradas: **corrigido** (limite de 5 tentativas em 15 minutos e ação `LOGIN_FALHOU`, seções 7 e 8).
5. O log de erro de banco podia mostrar o valor repetido (ex.: um e-mail): **corrigido** (seção 8).
6. Perfis bloqueados ainda abriam pelo endereço direto (`/startups/{id}` e `/mentores/{id}`): **corrigido** (agora respondem 404, como nas listas).

**Limitações conhecidas (melhorias futuras):**
- O site de uma startup aparece para qualquer usuário logado nas listas de startups (é dado da empresa, não da pessoa, mas pode ficar só depois do aceite do convite).
- O token de login fica no `localStorage` do navegador (padrão em aplicações de página única; o risco depende de uma falha de XSS, e o Angular já escapa o HTML exibido).
- Não há exclusão automática de contas inativas.
- A documentação da API (Swagger) é pública em produção (não contém dados, só a descrição das rotas).
- O limite de tentativas é por conta: alguém que erre a senha de propósito pode pausar o login de outra pessoa por 15 minutos. Foi a troca escolhida para proteger a senha; a pessoa volta a entrar sozinha depois da pausa.

## 12. Evidências de testes

Testes automatizados que comprovam as regras deste documento (28/11/2026):

| Área | Testes | Resultado |
|---|---|---|
| Backend, `LgpdTest` (aceite no cadastro, exclusão auditada, máscara do e-mail, baixar meus dados, aceite pendente) | 26 testes | Todos passaram |
| Backend completo (`mvn verify`) | 350 testes | 0 falhas |
| Frontend completo (`npm test`), incluindo `ContaService`, nome do arquivo de download e nomes das ações do registro | 187 specs | 0 falhas |
| Backend, `LimiteLoginTest` (senha errada no registro, pausa depois de 5 erros, pausa sem novas linhas, 4 erros ainda deixam entrar, tentativas antigas não contam, limite por conta, e-mail inexistente sem registro) (01/12/2026) | 7 testes | A CONFIRMAR |
| Backend, `LogSemDadosPessoaisTest` (log de erro de banco sem o dado da pessoa) e `AdminTest` (perfil bloqueado não abre pelo endereço) (01/12/2026) | 4 testes | A CONFIRMAR |

Exemplos do que os testes conferem: cadastro sem aceite ou com versão antiga é recusado e não grava nada; a exclusão grava `EXCLUIR_CONTA` com e-mail mascarado e outra pessoa não consegue excluir a conta (403); o arquivo de dados traz só as mentorias da própria pessoa, não traz o hash da senha nem o e-mail do admin; admin e pessoas sem login não baixam dados (403 e 401).

## 13. Contato

Dúvidas, pedidos sobre dados pessoais ou comunicação de incidentes: **ponti.mentorias@gmail.com**. Respondemos em até 15 dias.
