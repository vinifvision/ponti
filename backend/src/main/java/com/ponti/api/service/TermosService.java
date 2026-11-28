package com.ponti.api.service;

import com.ponti.api.model.AcaoAuditoria;
import com.ponti.api.model.RegistroAuditoria;
import com.ponti.api.model.Termos;
import com.ponti.api.model.Usuario;
import com.ponti.api.repository.RegistroAuditoriaRepository;
import com.ponti.api.repository.UsuarioRepository;
import com.ponti.api.seguranca.Acesso;
import com.ponti.api.seguranca.UsuarioLogado;
import java.time.Clock;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

// Aceite dos Termos de Uso e da Política de Privacidade (LGPD), num lugar só:
// no cadastro e quando a pessoa entra com o aceite pendente (conta antiga ou termos que mudaram de versão).
@Service
public class TermosService {

    private final UsuarioRepository usuarioRepository;
    private final RegistroAuditoriaRepository auditoriaRepository;
    private final Clock relogio;

    public TermosService(UsuarioRepository usuarioRepository, RegistroAuditoriaRepository auditoriaRepository,
                         Clock relogio) {
        this.usuarioRepository = usuarioRepository;
        this.auditoriaRepository = auditoriaRepository;
        this.relogio = relogio;
    }

    // Só passa com o aceite da versão atual. Se o texto mudou enquanto a pessoa lia, ela precisa aceitar de novo.
    public static void exigirAceite(Boolean aceitou, String versao) {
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
    public Usuario registrarAceite(Usuario usuario, String descricao) {
        Instant agora = Instant.now(relogio);
        usuario.aceitarTermos(Termos.VERSAO_ATUAL, agora);
        Usuario salvo = usuarioRepository.save(usuario);
        auditoriaRepository.save(new RegistroAuditoria(salvo, AcaoAuditoria.ACEITAR_TERMOS, salvo.getId(), descricao,
                "Termos de Uso e Política de Privacidade, versão " + Termos.VERSAO_ATUAL, agora));
        return salvo;
    }

    // Aceite pendente (janela que aparece no login). Se a pessoa já aceitou a versão atual, nada muda.
    @Transactional
    public void aceitarPendente(UsuarioLogado logado, String versao) {
        exigirAceite(true, versao);
        Usuario usuario;
        if (logado.startupId() != null) {
            usuario = usuarioRepository.findByStartupId(logado.startupId()).orElseThrow(TermosService::naoEncontrada);
        } else if (logado.mentorId() != null) {
            usuario = usuarioRepository.findByMentorId(logado.mentorId()).orElseThrow(TermosService::naoEncontrada);
        } else {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, Acesso.SEM_PERMISSAO);
        }
        if (!Termos.VERSAO_ATUAL.equals(usuario.getTermosVersao())) {
            registrarAceite(usuario, "Aceite no login (termos pendentes)");
        }
    }

    // Startup ou mentor que ainda não aceitou a versão atual. O admin não usa os termos de usuário.
    public static boolean pendente(Usuario usuario) {
        return usuario.getTipo() != com.ponti.api.model.TipoUsuario.ADMIN
                && !Termos.VERSAO_ATUAL.equals(usuario.getTermosVersao());
    }

    private static ResponseStatusException naoEncontrada() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Conta não encontrada");
    }
}
