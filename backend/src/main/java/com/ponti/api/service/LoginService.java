package com.ponti.api.service;

import com.ponti.api.model.AcaoAuditoria;
import com.ponti.api.model.RegistroAuditoria;
import com.ponti.api.model.Usuario;
import com.ponti.api.repository.RegistroAuditoriaRepository;
import com.ponti.api.repository.UsuarioRepository;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

// Confere e-mail e senha.
@Service
public class LoginService {

    private static final String CREDENCIAIS_INVALIDAS = "E-mail ou senha inválidos";
    public static final String CONTA_BLOQUEADA =
            "Sua conta está bloqueada. Se achar que é um engano, ou para pedir seus dados, escreva para ponti.mentorias@gmail.com.";

    // Limite de tentativas: depois de MAX_TENTATIVAS senhas erradas na mesma conta dentro de JANELA,
    // o login dessa conta fica pausado até a tentativa mais antiga sair da janela.
    public static final int MAX_TENTATIVAS = 5;
    public static final Duration JANELA = Duration.ofMinutes(15);
    public static final String MUITAS_TENTATIVAS =
            "Muitas tentativas de login com senha errada. Espere 15 minutos e tente de novo.";

    private final UsuarioRepository usuarioRepository;
    private final RegistroAuditoriaRepository auditoriaRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock relogio;

    // Hash de uma senha qualquer, usado quando o e-mail não existe (ver autenticar)
    private final String hashFicticio;

    public LoginService(UsuarioRepository usuarioRepository, RegistroAuditoriaRepository auditoriaRepository,
                        PasswordEncoder passwordEncoder, Clock relogio) {
        this.usuarioRepository = usuarioRepository;
        this.auditoriaRepository = auditoriaRepository;
        this.passwordEncoder = passwordEncoder;
        this.relogio = relogio;
        this.hashFicticio = passwordEncoder.encode("senha-ficticia-para-comparacao");
    }

    // A resposta é a mesma para "e-mail não existe" e "senha errada", para não revelar
    // quais e-mails têm cadastro. Pelo mesmo motivo, mesmo sem usuário a senha é comparada
    // com um hash fictício: assim as duas situações demoram o mesmo tempo para responder.
    public Usuario autenticar(String email, String senha) {
        Optional<Usuario> usuario = usuarioRepository.findByEmail(Usuario.normalizarEmail(email));
        Instant agora = Instant.now(relogio);

        // Conta com tentativas demais: nem confere a senha (assim quem tenta adivinhar não descobre
        // se acertou) e não grava outra linha no registro (o registro não cresce sem parar num ataque)
        if (usuario.isPresent() && tentativasRecentes(usuario.get(), agora) >= MAX_TENTATIVAS) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, MUITAS_TENTATIVAS);
        }

        String hash = usuario.map(Usuario::getSenhaHash).orElse(hashFicticio);
        boolean senhaConfere = passwordEncoder.matches(senha, hash);
        if (usuario.isEmpty() || !senhaConfere) {
            usuario.ifPresent(u -> registrarFalha(u, agora));
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, CREDENCIAIS_INVALIDAS);
        }
        // Só avisa do bloqueio depois de a senha conferir, para não revelar nada a quem não é dono da conta
        if (usuario.get().estaBloqueado()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, CONTA_BLOQUEADA);
        }
        registrarAcesso(usuario.get());
        return usuario.get();
    }

    // Senhas erradas nesta conta dentro da janela (contadas no registro de auditoria, então o limite
    // continua valendo mesmo se o servidor reiniciar)
    private long tentativasRecentes(Usuario usuario, Instant agora) {
        return auditoriaRepository.countByAlvoUsuarioIdAndAcaoAndCriadoEmAfter(
                usuario.getId(), AcaoAuditoria.LOGIN_FALHOU, agora.minus(JANELA));
    }

    // Senha errada numa conta que existe: fica no registro de auditoria. E-mail que não existe não
    // gera linha (não há conta para proteger, e o registro não guarda e-mails digitados por estranhos).
    private void registrarFalha(Usuario usuario, Instant agora) {
        long tentativa = tentativasRecentes(usuario, agora) + 1;
        String motivo = tentativa >= MAX_TENTATIVAS
                ? "Senha errada (" + tentativa + "ª tentativa em 15 minutos). Login pausado por 15 minutos."
                : "Senha errada (" + tentativa + "ª tentativa em 15 minutos)";
        auditoriaRepository.save(new RegistroAuditoria(usuario, AcaoAuditoria.LOGIN_FALHOU, usuario.getId(),
                "Tentativa de login", motivo, agora));
    }

    // Guarda o último acesso (usado pelo ranking de mentores). O Usuario decide se já passou
    // 1 hora desde o anterior; só então gravamos, para não escrever no banco a cada requisição.
    public void registrarAcesso(Usuario usuario) {
        if (usuario.registrarAcesso(Instant.now(relogio))) {
            usuarioRepository.save(usuario);
        }
    }
}
