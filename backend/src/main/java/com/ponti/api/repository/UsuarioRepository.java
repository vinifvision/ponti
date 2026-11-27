package com.ponti.api.repository;

import com.ponti.api.model.Usuario;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    // Impede dois cadastros com o mesmo e-mail
    boolean existsByEmail(String email);

    // Usado pelo login
    Optional<Usuario> findByEmail(String email);

    // Contas de mentor (o ranking lê o último acesso de cada uma)
    List<Usuario> findByMentorIdNotNull();

    // Contas bloqueadas pelo admin (somem das buscas e recomendações, ver ContasBloqueadas)
    List<Usuario> findByBloqueadoTrue();

    // Dono de um perfil (usado na exclusão de conta e no download dos dados)
    Optional<Usuario> findByStartupId(Long startupId);
    Optional<Usuario> findByMentorId(Long mentorId);

    // Usado ao excluir a conta (ver ContaService)
    void deleteByStartupId(Long startupId);
    void deleteByMentorId(Long mentorId);
}
