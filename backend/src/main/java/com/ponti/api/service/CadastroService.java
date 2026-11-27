package com.ponti.api.service;

import com.ponti.api.model.AcaoAuditoria;
import com.ponti.api.model.RegistroAuditoria;
import com.ponti.api.model.Termos;
import com.ponti.api.repository.RegistroAuditoriaRepository;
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
    private final RegistroAuditoriaRepository auditoriaRepository;

    public CadastroService(UsuarioRepository usuarioRepository,
                           StartupRepository startupRepository,
                           MentorRepository mentorRepository,
                           CertificacaoRepository certificacaoRepository,
                           PasswordEncoder passwordEncoder,
                           Clock relogio,
                           RegistroAuditoriaRepository auditoriaRepository) {
        this.usuarioRepository = usuarioRepository;
        this.startupRepository = startupRepository;
        this.mentorRepository = mentorRepository;
        this.certificacaoRepository = certificacaoRepository;
        this.passwordEncoder = passwordEncoder;
        this.relogio = relogio;
        this.auditoriaRepository = auditoriaRepository;
    }

    @Transactional
    public Usuario cadastrarStartup(CadastroStartup dados) {
        exigirAceite(dados.aceitouTermos(), dados.versaoTermos());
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
        // estagioMaturidade fica vazio: é preenchido depois, pelo formulário de maturidade

        usuario.setStartupId(startupRepository.save(startup).getId());
        return salvarComAceite(usuario, "Cadastro de startup");
    }

    @Transactional
    public Usuario cadastrarMentor(CadastroMentor dados) {
        exigirAceite(dados.aceitouTermos(), dados.versaoTermos());
        Usuario usuario = novoUsuario(dados.email(), dados.senha(), TipoUsuario.MENTOR);

        Mentor mentor = new Mentor();
        mentor.setNome(dados.nome());
        mentor.setAreasAtuacao(dados.areaAtuacao());
        mentor.setAnosExperiencia(dados.anosExperiencia());
        mentor.setBio(dados.sobre());
        mentor.setEcossistemas(dados.ecossistemas());
        mentor.setTemas(dados.temas());
        mentor.setFotoUrl(dados.fotoUrl());
        mentor.setVideoUrl(dados.videoUrl());
        mentor.setLinkedinUrl(dados.linkedinUrl());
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
        return salvarComAceite(usuario, "Cadastro de mentor");
    }

    // LGPD: o cadastro só passa com o aceite da versão atual dos Termos de Uso e da Política de Privacidade.
    // Se o texto mudou enquanto a pessoa preenchia o formulário, ela precisa ler e aceitar de novo.
    private static void exigirAceite(Boolean aceitou, String versao) {
        if (!Boolean.TRUE.equals(aceitou)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "É preciso aceitar os Termos de Uso e a Política de Privacidade");
        }
        if (!Termos.VERSAO_ATUAL.equals(versao)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Os Termos de Uso mudaram. Recarregue a página e aceite a versão atual.");
        }
    }

    // Grava a conta com a data e a versão do aceite, e deixa o aceite no registro de auditoria
    private Usuario salvarComAceite(Usuario usuario, String descricao) {
        Instant agora = Instant.now(relogio);
        usuario.aceitarTermos(Termos.VERSAO_ATUAL, agora);
        Usuario salvo = usuarioRepository.save(usuario);
        auditoriaRepository.save(new RegistroAuditoria(salvo, AcaoAuditoria.ACEITAR_TERMOS, salvo.getId(), descricao,
                "Termos de Uso e Política de Privacidade, versão " + Termos.VERSAO_ATUAL, agora));
        return salvo;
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
