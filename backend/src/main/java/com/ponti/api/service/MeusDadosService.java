package com.ponti.api.service;

import com.ponti.api.dto.MeusDados;
import com.ponti.api.model.AcaoAuditoria;
import com.ponti.api.model.Acompanhamento;
import com.ponti.api.model.Agendamento;
import com.ponti.api.model.Anexo;
import com.ponti.api.model.Atividade;
import com.ponti.api.model.Avaliacao;
import com.ponti.api.model.Entrega;
import com.ponti.api.model.Mentor;
import com.ponti.api.model.RegistroAuditoria;
import com.ponti.api.model.Startup;
import com.ponti.api.model.Usuario;
import com.ponti.api.repository.AcompanhamentoRepository;
import com.ponti.api.repository.AgendamentoRepository;
import com.ponti.api.repository.AnexoRepository;
import com.ponti.api.repository.AtividadeRepository;
import com.ponti.api.repository.AvaliacaoRepository;
import com.ponti.api.repository.CertificacaoRepository;
import com.ponti.api.repository.ComentarioRepository;
import com.ponti.api.repository.ConviteRepository;
import com.ponti.api.repository.DisponibilidadeRepository;
import com.ponti.api.repository.EntregaRepository;
import com.ponti.api.repository.MentorRepository;
import com.ponti.api.repository.MetaRepository;
import com.ponti.api.repository.RegistroAuditoriaRepository;
import com.ponti.api.repository.StartupRepository;
import com.ponti.api.repository.UsuarioRepository;
import com.ponti.api.seguranca.Acesso;
import com.ponti.api.seguranca.UsuarioLogado;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

// "Baixar meus dados" (LGPD): junta tudo que é da pessoa logada e deixa o download no registro de auditoria.
// Cada consulta usa o id do perfil de quem está logado, então ninguém recebe dados de outra conta.
@Service
public class MeusDadosService {

    private final UsuarioRepository usuarioRepository;
    private final StartupRepository startupRepository;
    private final MentorRepository mentorRepository;
    private final CertificacaoRepository certificacaoRepository;
    private final DisponibilidadeRepository disponibilidadeRepository;
    private final ConviteRepository conviteRepository;
    private final AgendamentoRepository agendamentoRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final AcompanhamentoRepository acompanhamentoRepository;
    private final MetaRepository metaRepository;
    private final AtividadeRepository atividadeRepository;
    private final EntregaRepository entregaRepository;
    private final ComentarioRepository comentarioRepository;
    private final AnexoRepository anexoRepository;
    private final RegistroAuditoriaRepository auditoriaRepository;
    private final Clock relogio;

    public MeusDadosService(UsuarioRepository usuarioRepository, StartupRepository startupRepository,
                            MentorRepository mentorRepository, CertificacaoRepository certificacaoRepository,
                            DisponibilidadeRepository disponibilidadeRepository, ConviteRepository conviteRepository,
                            AgendamentoRepository agendamentoRepository, AvaliacaoRepository avaliacaoRepository,
                            AcompanhamentoRepository acompanhamentoRepository, MetaRepository metaRepository,
                            AtividadeRepository atividadeRepository, EntregaRepository entregaRepository,
                            ComentarioRepository comentarioRepository, AnexoRepository anexoRepository,
                            RegistroAuditoriaRepository auditoriaRepository, Clock relogio) {
        this.usuarioRepository = usuarioRepository;
        this.startupRepository = startupRepository;
        this.mentorRepository = mentorRepository;
        this.certificacaoRepository = certificacaoRepository;
        this.disponibilidadeRepository = disponibilidadeRepository;
        this.conviteRepository = conviteRepository;
        this.agendamentoRepository = agendamentoRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.acompanhamentoRepository = acompanhamentoRepository;
        this.metaRepository = metaRepository;
        this.atividadeRepository = atividadeRepository;
        this.entregaRepository = entregaRepository;
        this.comentarioRepository = comentarioRepository;
        this.anexoRepository = anexoRepository;
        this.auditoriaRepository = auditoriaRepository;
        this.relogio = relogio;
    }

    @Transactional
    public MeusDados gerar(UsuarioLogado logado) {
        if (logado.startupId() != null) {
            return daStartup(logado.startupId());
        }
        if (logado.mentorId() != null) {
            return doMentor(logado.mentorId());
        }
        // O admin não tem perfil na plataforma
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, Acesso.SEM_PERMISSAO);
    }

    private MeusDados daStartup(Long startupId) {
        Usuario usuario = usuarioRepository.findByStartupId(startupId).orElseThrow(MeusDadosService::naoEncontrada);
        Startup startup = startupRepository.findById(startupId).orElseThrow(MeusDadosService::naoEncontrada);
        Instant agora = registrarDownload(usuario, "Dados da startup");

        List<Agendamento> agendamentos = agendamentoRepository.findByStartupIdOrderByInicioAsc(startupId);
        List<Long> idsAgendamentos = agendamentos.stream().map(Agendamento::getId).toList();
        List<Avaliacao> avaliacoes = idsAgendamentos.isEmpty() ? List.of()
                : avaliacaoRepository.findByAgendamentoIdIn(idsAgendamentos);

        return new MeusDados(agora, MeusDados.SOBRE, conta(usuario), startup,
                new MeusDados.Contato(startup.getWhatsapp(), startup.isCompartilharWhatsapp()),
                certificacaoRepository.findByStartupIdOrderByAnoInicioDescIdDesc(startupId),
                List.of(),
                conviteRepository.findByStartupId(startupId),
                agendamentos,
                avaliacoes,
                acompanhamentos(acompanhamentoRepository.findByStartupId(startupId)),
                historico(usuario));
    }

    private MeusDados doMentor(Long mentorId) {
        Usuario usuario = usuarioRepository.findByMentorId(mentorId).orElseThrow(MeusDadosService::naoEncontrada);
        Mentor mentor = mentorRepository.findById(mentorId).orElseThrow(MeusDadosService::naoEncontrada);
        Instant agora = registrarDownload(usuario, "Dados do mentor");

        return new MeusDados(agora, MeusDados.SOBRE, conta(usuario), mentor,
                new MeusDados.Contato(mentor.getWhatsapp(), mentor.isCompartilharWhatsapp()),
                certificacaoRepository.findByMentorIdOrderByAnoInicioDescIdDesc(mentorId),
                disponibilidadeRepository.findByMentorId(mentorId),
                conviteRepository.findByMentorId(mentorId),
                agendamentoRepository.findByMentorIdOrderByInicioAsc(mentorId),
                avaliacaoRepository.findByMentorIdOrderByCriadoEmDesc(mentorId),
                acompanhamentos(acompanhamentoRepository.findByMentorId(mentorId)),
                historico(usuario));
    }

    // Gravado antes de montar o arquivo, para o próprio download já aparecer no histórico
    private Instant registrarDownload(Usuario usuario, String descricao) {
        Instant agora = Instant.now(relogio);
        auditoriaRepository.save(new RegistroAuditoria(usuario, AcaoAuditoria.BAIXAR_DADOS, usuario.getId(),
                descricao, null, agora));
        return agora;
    }

    private static MeusDados.Conta conta(Usuario u) {
        return new MeusDados.Conta(u.getId(), u.getEmail(), u.getTipo(), u.getCriadoEm(), u.getUltimoAcessoEm(),
                u.getTermosVersao(), u.getTermosAceitosEm());
    }

    private List<MeusDados.RegistroDaConta> historico(Usuario usuario) {
        return auditoriaRepository.findByAlvoUsuarioIdOrderByCriadoEmDescIdDesc(usuario.getId()).stream()
                .map(r -> new MeusDados.RegistroDaConta(r.getAcao(), r.getMotivo(), r.getCriadoEm()))
                .toList();
    }

    private List<MeusDados.AcompanhamentoCompleto> acompanhamentos(List<Acompanhamento> lista) {
        return lista.stream().map(a -> new MeusDados.AcompanhamentoCompleto(
                a,
                metaRepository.findByAcompanhamentoIdOrderByOrdemAsc(a.getId()),
                atividadeRepository.findByAcompanhamentoIdOrderByPrazoAscIdAsc(a.getId()).stream()
                        .map(this::atividade).toList(),
                anexoRepository.findByAcompanhamentoId(a.getId()).stream().map(MeusDadosService::anexo).toList()
        )).toList();
    }

    private MeusDados.AtividadeCompleta atividade(Atividade atividade) {
        return new MeusDados.AtividadeCompleta(atividade,
                entregaRepository.findByAtividadeIdOrderByIdAsc(atividade.getId()).stream()
                        .map(this::entrega).toList());
    }

    private MeusDados.EntregaCompleta entrega(Entrega entrega) {
        return new MeusDados.EntregaCompleta(entrega, comentarioRepository.findByEntregaIdOrderByIdAsc(entrega.getId()));
    }

    // Só o que interessa à pessoa: o caminho interno no Storage fica de fora
    private static MeusDados.ArquivoAnexo anexo(Anexo a) {
        return new MeusDados.ArquivoAnexo(a.getId(), a.getAtividadeId(), a.getEntregaId(), a.getNome(),
                a.getTamanho(), a.getTipoConteudo(), a.getCriadoEm());
    }

    private static ResponseStatusException naoEncontrada() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Conta não encontrada");
    }
}
