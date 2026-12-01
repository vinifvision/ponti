package com.ponti.api.service;

import com.ponti.api.model.RegistroAuditoria;
import com.ponti.api.model.Usuario;
import com.ponti.api.repository.RegistroAuditoriaRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import com.ponti.api.repository.AgendamentoRepository;
import com.ponti.api.repository.AvaliacaoRepository;
import com.ponti.api.repository.CertificacaoRepository;
import com.ponti.api.repository.ConviteRepository;
import com.ponti.api.repository.DisponibilidadeRepository;
import com.ponti.api.repository.MentorRepository;
import com.ponti.api.repository.StartupRepository;
import com.ponti.api.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

// Exclusão de conta: apaga o perfil e tudo que depende dele (login, agendamentos,
// sugestões, certificações, agenda, avaliações e acompanhamentos), numa transação só, para não sobrar dado solto.
@Service
public class ContaService {

    private final StartupRepository startupRepository;
    private final MentorRepository mentorRepository;
    private final UsuarioRepository usuarioRepository;
    private final AgendamentoRepository agendamentoRepository;
    private final ConviteRepository conviteRepository;
    private final CertificacaoRepository certificacaoRepository;
    private final DisponibilidadeRepository disponibilidadeRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final AcompanhamentoService acompanhamentoService;
    private final RegistroAuditoriaRepository auditoriaRepository;
    private final Clock relogio;
    private final FotoPerfilService fotoPerfilService;

    public ContaService(StartupRepository startupRepository,
                        MentorRepository mentorRepository,
                        UsuarioRepository usuarioRepository,
                        AgendamentoRepository agendamentoRepository,
                        ConviteRepository conviteRepository,
                        CertificacaoRepository certificacaoRepository,
                        DisponibilidadeRepository disponibilidadeRepository,
                        AvaliacaoRepository avaliacaoRepository,
                        AcompanhamentoService acompanhamentoService,
                        RegistroAuditoriaRepository auditoriaRepository,
                        Clock relogio,
                        FotoPerfilService fotoPerfilService) {
        this.fotoPerfilService = fotoPerfilService;
        this.startupRepository = startupRepository;
        this.mentorRepository = mentorRepository;
        this.usuarioRepository = usuarioRepository;
        this.agendamentoRepository = agendamentoRepository;
        this.conviteRepository = conviteRepository;
        this.certificacaoRepository = certificacaoRepository;
        this.disponibilidadeRepository = disponibilidadeRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.acompanhamentoService = acompanhamentoService;
        this.auditoriaRepository = auditoriaRepository;
        this.relogio = relogio;
    }

    // LGPD: fica a prova de que a conta foi excluída (com o e-mail mascarado), na mesma transação da exclusão
    private void registrarExclusao(Optional<Usuario> usuario, String descricao) {
        usuario.ifPresent(u -> auditoriaRepository.save(
                RegistroAuditoria.exclusaoDeConta(u, descricao, Instant.now(relogio))));
    }

    @Transactional
    public void excluirStartup(Long startupId) {
        if (!startupRepository.existsById(startupId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Startup não encontrada");
        }
        registrarExclusao(usuarioRepository.findByStartupId(startupId), "Conta de startup");
        // LGPD: a foto enviada como arquivo também sai do armazenamento
        startupRepository.findById(startupId).ifPresent(s -> fotoPerfilService.apagar(s.getFotoArquivo()));
        acompanhamentoService.apagarDaStartup(startupId);
        avaliacaoRepository.deleteByStartupId(startupId);
        agendamentoRepository.deleteByStartupId(startupId);
        conviteRepository.deleteByStartupId(startupId);
        certificacaoRepository.deleteByStartupId(startupId);
        usuarioRepository.deleteByStartupId(startupId);
        startupRepository.deleteById(startupId);
    }

    @Transactional
    public void excluirMentor(Long mentorId) {
        if (!mentorRepository.existsById(mentorId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Mentor não encontrado(a)");
        }
        registrarExclusao(usuarioRepository.findByMentorId(mentorId), "Conta de mentor");
        mentorRepository.findById(mentorId).ifPresent(m -> fotoPerfilService.apagar(m.getFotoArquivo()));
        acompanhamentoService.apagarDoMentor(mentorId);
        avaliacaoRepository.deleteByMentorId(mentorId);
        agendamentoRepository.deleteByMentorId(mentorId);
        conviteRepository.deleteByMentorId(mentorId);
        certificacaoRepository.deleteByMentorId(mentorId);
        disponibilidadeRepository.deleteByMentorId(mentorId);
        usuarioRepository.deleteByMentorId(mentorId);
        mentorRepository.deleteById(mentorId);
    }
}
