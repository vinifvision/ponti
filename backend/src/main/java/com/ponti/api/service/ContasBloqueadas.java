package com.ponti.api.service;

import com.ponti.api.model.Usuario;
import com.ponti.api.repository.UsuarioRepository;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

// Perfis cujas contas o admin bloqueou. Eles somem das listas, das buscas, das recomendações
// e também do endereço direto do perfil (404, como se não existissem).
@Service
public class ContasBloqueadas {

    private final UsuarioRepository usuarioRepository;

    public ContasBloqueadas(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    public Set<Long> mentores() {
        return usuarioRepository.findByBloqueadoTrue().stream()
                .map(Usuario::getMentorId).filter(Objects::nonNull).collect(Collectors.toSet());
    }

    // Um perfil só (abrir pelo endereço direto, ex.: GET /mentores/{id})
    public boolean mentorBloqueado(Long mentorId) {
        return usuarioRepository.findByMentorId(mentorId).map(Usuario::estaBloqueado).orElse(false);
    }

    public boolean startupBloqueada(Long startupId) {
        return usuarioRepository.findByStartupId(startupId).map(Usuario::estaBloqueado).orElse(false);
    }

    public Set<Long> startups() {
        return usuarioRepository.findByBloqueadoTrue().stream()
                .map(Usuario::getStartupId).filter(Objects::nonNull).collect(Collectors.toSet());
    }
}
