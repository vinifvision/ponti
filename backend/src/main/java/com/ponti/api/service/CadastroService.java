package com.ponti.api.service;

import com.ponti.api.dto.CadastroMentor;
import com.ponti.api.dto.CadastroStartup;
import com.ponti.api.dto.NovaCertificacao;
import com.ponti.api.model.Certificacao;
import com.ponti.api.model.Mentor;
import com.ponti.api.model.Startup;
import com.ponti.api.model.TipoUsuario;
import com.ponti.api.model.Usuario;
import com.ponti.api.repository.CertificacaoRepository;
import com.ponti.api.repository.MentorRepository;
import com.ponti.api.repository.StartupRepository;
import com.ponti.api.repository.UsuarioRepository;
import java.time.Clock;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

// Cria o perfil (startup ou mentor) e o usuário dono dele.
// @Transactional: se algo falhar no meio, nada é gravado (não sobra perfil sem usuário).
@Service
public class CadastroService {

    private final UsuarioRepository usuarioRepository;
    private final StartupRepository startupRepository;
    private final MentorRepository mentorRepository;
    private final CertificacaoRepository certificacaoRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock relogio;
    private final TermosService termosService;

    public CadastroService(UsuarioRepository usuarioRepository,
                           StartupRepository startupRepository,
                           MentorRepository mentorRepository,
                           CertificacaoRepository certificacaoRepository,
                           PasswordEncoder passwordEncoder,
                           Clock relogio,
                           TermosService termosService) {
        this.usuarioRepository = usuarioRepository;
        this.startupRepository = startupRepository;
        this.mentorRepository = mentorRepository;
        this.certificacaoRepository = certificacaoRepository;
        this.passwordEncoder = passwordEncoder;
        this.relogio = relogio;
        this.termosService = termosService;
    }

    @Transactional
    public Usuario cadastrarStartup(CadastroStartup dados) {
        TermosService.exigirAceite(dados.aceitouTermos(), dados.versaoTermos());
        Usuario usuario = novoUsuario(dados.email(), dados.senha(), TipoUsuario.STARTUP);

        Startup startup = new Startup();
        startup.setNome(dados.nome());
        startup.setSegmento(dados.areaAtuacao());
        startup.setDescricao(dados.sobre());
        startup.setCidade(dados.cidade());
        startup.setEstado(dados.estado());
        startup.setVideoPitchUrl(dados.videoPitchUrl());
        startup.setFotoUrl(dados.fotoUrl());
        startup.setSite(dados.site());
        startup.setWhatsapp(dados.whatsapp());
        startup.setCompartilharWhatsapp(dados.compartilharWhatsapp());
        startup.setNecessidades(dados.necessidades());
        startup.setOrcamentoSessao(dados.orcamentoSessao());
        // estagioMaturidade fica vazio: é preenchido depois, pelo formulário de maturidade

        usuario.setStartupId(startupRepository.save(startup).getId());
        return termosService.registrarAceite(usuario, "Cadastro de startup");
    }

    @Transactional
    public Usuario cadastrarMentor(CadastroMentor dados) {
        TermosService.exigirAceite(dados.aceitouTermos(), dados.versaoTermos());
        Usuario usuario = novoUsuario(dados.email(), dados.senha(), TipoUsuario.MENTOR);

        Mentor mentor = new Mentor();
        mentor.setNome(dados.nome());
        mentor.setAreasAtuacao(dados.areaAtuacao());
        mentor.setAnosExperiencia(dados.anosExperiencia());
        mentor.setBio(dados.sobre());
        mentor.setEcossistemas(dados.ecossistemas());
        mentor.setTemas(dados.temas());
        mentor.setFases(dados.fases());
        mentor.setFotoUrl(dados.fotoUrl());
        mentor.setVideoUrl(dados.videoUrl());
        mentor.setLinkedinUrl(dados.linkedinUrl());
        mentor.setCidade(vazioViraNulo(dados.cidade()));
        mentor.setEstado(dados.estado());
        mentor.setCargoAtual(vazioViraNulo(dados.cargoAtual()));
        mentor.setWhatsapp(dados.whatsapp());
        mentor.setCompartilharWhatsapp(dados.compartilharWhatsapp());
        mentor.setValorSessao(dados.valorSessao());
        mentor.setDuracaoSessaoMinutos(dados.duracaoSessaoMinutos());
        mentor.setCriadoEm(Instant.now(relogio));

        Long mentorId = mentorRepository.save(mentor).getId();
        if (dados.certificacoes() != null) {
            for (NovaCertificacao nova : dados.certificacoes()) {
                Certificacao certificacao = nova.paraEntidade();
                certificacao.setMentorId(mentorId);
                certificacaoRepository.save(certificacao);
            }
        }

        usuario.setMentorId(mentorId);
        return termosService.registrarAceite(usuario, "Cadastro de mentor");
    }

    private static String vazioViraNulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    private Usuario novoUsuario(String email, String senha, TipoUsuario tipo) {
        String emailNormalizado = Usuario.normalizarEmail(email);
        if (usuarioRepository.existsByEmail(emailNormalizado)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este e-mail já está cadastrado");
        }

        Usuario usuario = new Usuario();
        usuario.setEmail(emailNormalizado);
        usuario.setSenhaHash(passwordEncoder.encode(senha));
        usuario.setTipo(tipo);
        return usuario;
    }
}
