// Termos de Uso e Política de Privacidade da Ponti (LGPD).
// Ao mudar o texto, suba VERSAO_TERMOS aqui E em backend/.../model/Termos.java (as duas precisam ser iguais).
// Quem aceitou a versão antiga vê a janela de aceite no próximo acesso.
export const VERSAO_TERMOS = '1.0';
export const ATUALIZADO_EM = '28 de novembro de 2026';
export const EMAIL_CONTATO = 'ponti.mentorias@gmail.com';

export interface SecaoLegal {
  titulo: string;
  paragrafos?: string[];
  itens?: string[];
}

export interface DocumentoLegal {
  titulo: string;
  resumo: string[];
  secoes: SecaoLegal[];
}

export const TERMOS_DE_USO: DocumentoLegal = {
  titulo: 'Termos de Uso',
  resumo: [
    'A Ponti conecta startups em fase inicial a mentores.',
    'Use dados verdadeiros e trate todo mundo com respeito.',
    'Nesta versão, os pagamentos são simulados: nenhum valor é cobrado.',
    'Você pode baixar seus dados ou excluir sua conta quando quiser.',
  ],
  secoes: [
    {
      titulo: 'O que é a Ponti',
      paragrafos: [
        'A Ponti é uma plataforma que conecta startups em fase de ideação ou validação a mentores. A startup encontra um mentor, agenda uma mentoria e, depois dela, pode seguir com um acompanhamento de atividades e metas. O mentor também pode encontrar startups e sugerir uma mentoria.',
        'A Ponti é o Projeto Integrador do curso de Análise e Desenvolvimento de Sistemas da Faculdade Senac Pernambuco, feito por uma equipe de estudantes.',
      ],
    },
    {
      titulo: 'Quem pode usar',
      paragrafos: [
        'A Ponti é para pessoas com 18 anos ou mais que representam uma startup ou atuam como mentoras. Ao criar a conta, você confirma que tem 18 anos ou mais e que as informações do cadastro são verdadeiras.',
      ],
    },
    {
      titulo: 'Sua conta',
      itens: [
        'Cada conta é de uma pessoa ou startup. Não compartilhe sua senha.',
        'Você é responsável pelo que acontece na sua conta. Se perceber um acesso estranho, fale com a gente.',
        'Mantenha seu perfil atualizado. Você pode corrigir seus dados a qualquer momento em "Editar perfil".',
      ],
    },
    {
      titulo: 'Mentorias e pagamentos',
      itens: [
        'O mentor define o preço e a duração das sessões. A mentoria só acontece depois que o mentor confirma e envia o link da reunião (Google Meet).',
        'Nesta versão da Ponti, o pagamento é simulado: nenhum valor é cobrado de verdade e nenhum dinheiro passa pela plataforma.',
        'As orientações dadas nas mentorias são de responsabilidade de cada mentor. A Ponti faz a conexão, mas não garante resultados para a startup.',
      ],
    },
    {
      titulo: 'Regras de convivência',
      paragrafos: ['Para a Ponti ser um bom lugar para todos, não é permitido:'],
      itens: [
        'Usar dados falsos ou se passar por outra pessoa ou empresa.',
        'Enviar mensagens ofensivas, discriminatórias, spam ou propaganda sem relação com a mentoria.',
        'Anexar arquivos com vírus, conteúdo ilegal ou que você não tenha direito de compartilhar.',
        'Usar dados de outras pessoas que você viu na Ponti para fins fora da plataforma sem autorização delas.',
      ],
    },
    {
      titulo: 'Bloqueio de conta',
      paragrafos: [
        'Se uma conta descumprir estas regras, a equipe da Ponti pode bloqueá-la. Todo bloqueio tem um motivo registrado. Se você achar que foi um engano, escreva para o e-mail de contato no fim desta página.',
      ],
    },
    {
      titulo: 'Excluir a conta',
      paragrafos: [
        'Você pode excluir sua conta quando quiser, em "Configurações". A exclusão apaga seu perfil, seu login e as mentorias, convites, avaliações e acompanhamentos ligados a você. Os detalhes estão na Política de Privacidade.',
      ],
    },
    {
      titulo: 'Mudanças nestes termos',
      paragrafos: [
        'Se estes termos mudarem, a versão sobe e você verá um aviso no próximo acesso para ler e aceitar a nova versão antes de continuar.',
      ],
    },
  ],
};

export const POLITICA_DE_PRIVACIDADE: DocumentoLegal = {
  titulo: 'Política de Privacidade',
  resumo: [
    'Guardamos só o que a Ponti precisa para funcionar.',
    'Seu e-mail e seu WhatsApp não aparecem no seu perfil.',
    'Não vendemos seus dados e não usamos cookies de rastreamento.',
    'Você pode baixar ou apagar seus dados a qualquer momento.',
  ],
  secoes: [
    {
      titulo: 'Quem cuida dos seus dados',
      paragrafos: [
        'A equipe do Projeto Integrador Ponti (Faculdade Senac Pernambuco) é a responsável pelos seus dados, seguindo a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018). Para qualquer pedido sobre seus dados, use o e-mail de contato no fim desta página.',
      ],
    },
    {
      titulo: 'Quais dados guardamos',
      itens: [
        'Conta: e-mail, senha (guardada só de forma embaralhada, que ninguém consegue ler), data de criação, último acesso e o aceite destes termos.',
        'Perfil: nome, descrição, área de atuação, temas, cidade, foto, links (site, vídeo, LinkedIn) e, para mentores, anos de experiência, preço e duração das sessões.',
        'Contato: WhatsApp (obrigatório para mentores e opcional para startups) e se você autoriza mostrá-lo.',
        'Uso da plataforma: convites, mentorias, avaliações, acompanhamentos, atividades, entregas, comentários e arquivos anexados.',
        'Pagamento simulado: só a bandeira e os 4 últimos dígitos do cartão. O número completo e o código de segurança nunca são guardados.',
        'Segurança: um registro das ações importantes na sua conta (aceite dos termos, download dos dados, bloqueio e exclusão).',
      ],
    },
    {
      titulo: 'Para que usamos e com qual base legal',
      itens: [
        'Criar sua conta, mostrar seu perfil, calcular a compatibilidade (match), agendar mentorias e fazer acompanhamentos: para cumprir o que a Ponti oferece a você (execução de contrato, art. 7º, V da LGPD).',
        'Mostrar seu WhatsApp à outra parte de uma mentoria confirmada: só com a sua autorização (consentimento, art. 7º, I). Você pode tirar a autorização a qualquer momento em "Editar perfil".',
        'Registro de ações e bloqueio de contas: para manter a plataforma segura e poder provar o que aconteceu, se for preciso (legítimo interesse e exercício regular de direitos, art. 7º, IX e VI).',
      ],
    },
    {
      titulo: 'Quem vê seus dados',
      itens: [
        'Outros usuários logados veem seu perfil público (nome, descrição, temas, cidade, foto e links). E-mail e WhatsApp não aparecem no perfil.',
        'O WhatsApp só aparece para a outra parte de uma mentoria confirmada, e só se você autorizar.',
        'O administrador da Ponti vê o e-mail e a situação das contas para cuidar da plataforma.',
        'Serviços que guardam a Ponti no ar: Vercel (site), Render (servidor) e Supabase (banco de dados e arquivos). Eles ficam nos Estados Unidos e só tratam os dados para manter a Ponti funcionando.',
        'Não vendemos nem alugamos seus dados para ninguém.',
      ],
    },
    {
      titulo: 'Por quanto tempo guardamos',
      itens: [
        'Enquanto sua conta existir.',
        'Quando você exclui a conta, apagamos na hora o perfil, o login, as mentorias, os convites, as avaliações, os acompanhamentos e os arquivos anexados.',
        'Fica só o registro de que a conta foi excluída, com o e-mail escondido (por exemplo, v***@gmail.com), guardado por até 5 anos para segurança e defesa em caso de disputa.',
      ],
    },
    {
      titulo: 'Como protegemos seus dados',
      itens: [
        'A senha é guardada de forma embaralhada (bcrypt) e nunca aparece para ninguém.',
        'Toda comunicação usa conexão segura (HTTPS), e o acesso expira depois de 8 horas.',
        'Cada pessoa só consegue ver e mudar os próprios dados privados.',
        'Os arquivos anexados ficam num armazenamento privado e só abrem por links temporários, que vencem em 1 hora.',
        'Senhas do banco e chaves do sistema ficam fora do código, em configurações protegidas do servidor.',
      ],
    },
    {
      titulo: 'Seus direitos',
      paragrafos: ['A LGPD (art. 18) garante a você:'],
      itens: [
        'Saber quais dados temos e receber uma cópia: use "Baixar meus dados", em Configurações.',
        'Corrigir dados errados ou desatualizados: em "Editar perfil".',
        'Excluir sua conta e seus dados: em Configurações.',
        'Tirar a autorização de mostrar seu WhatsApp: em "Editar perfil".',
        'Saber com quem compartilhamos seus dados: veja "Quem vê seus dados", acima.',
        'Reclamar na Autoridade Nacional de Proteção de Dados (ANPD), se achar que seus direitos não foram respeitados.',
      ],
    },
    {
      titulo: 'Navegador e cookies',
      paragrafos: [
        'A Ponti não usa cookies de propaganda nem de rastreamento. No seu navegador fica guardada só a sua sessão, para você continuar logado ao recarregar a página. Ao clicar em "Sair da conta", ela é apagada.',
      ],
    },
    {
      titulo: 'Menores de idade',
      paragrafos: ['A Ponti não é feita para menores de 18 anos e não coleta dados deles de propósito.'],
    },
    {
      titulo: 'Mudanças nesta política',
      paragrafos: [
        'Se esta política mudar, a versão sobe e você verá um aviso no próximo acesso para ler e aceitar a nova versão.',
      ],
    },
  ],
};
