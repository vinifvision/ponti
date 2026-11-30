package com.ponti.api.config;

import com.ponti.api.repository.MentorRepository;
import com.ponti.api.repository.UsuarioRepository;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

// Cidade, UF e cargo atual dos mentores de DEMONSTRAÇÃO, para o filtro por localização ter o que mostrar.
// Mesmo jeito do FasesDosMentoresDemo: roda depois dos carregadores e TODA vez que o app sobe,
// mesmo com o banco já carregado (como o do Supabase). Só preenche quem ainda está sem cidade:
// se o mentor já informou a dele pela tela, nada muda.
@Component
@Order(6)
@ConditionalOnProperty(name = "ponti.demo.completo", havingValue = "true", matchIfMissing = true)
public class PerfilDosMentoresDemo implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(PerfilDosMentoresDemo.class);

    // e-mail -> { cidade, UF, cargo atual (null = não informado) }
    static final Map<String, String[]> PERFIS = new LinkedHashMap<>();
    static {
        PERFIS.put("camila@exemplo.com", new String[] {"Recife", "PE", "Gerente de produto"});
        PERFIS.put("rafael@exemplo.com", new String[] {"São Paulo", "SP", "Investidor-anjo"});
        PERFIS.put("beatriz@exemplo.com", new String[] {"Recife", "PE", "Head de growth"});
        PERFIS.put("thiago@exemplo.com", new String[] {"Recife", "PE", "CTO de healthtech"});
        PERFIS.put("fernanda@exemplo.com", new String[] {"Olinda", "PE", "Advogada de startups"});
        PERFIS.put("marcos@exemplo.com", new String[] {"Caruaru", "PE", "Consultor de vendas B2B"});
        PERFIS.put("anapaula@exemplo.com", new String[] {"Petrolina", "PE", "Pesquisadora em agronomia"});
        PERFIS.put("diego@exemplo.com", new String[] {"João Pessoa", "PB", "Designer instrucional"});
        PERFIS.put("patricia@exemplo.com", new String[] {"São Paulo", "SP", "Consultora regulatória em saúde"});
        PERFIS.put("lucas@exemplo.com", new String[] {"Recife", "PE", "Facilitador de Lean Startup"});
        PERFIS.put("juliana@exemplo.com", new String[] {"Recife", "PE", "Zootecnista e professora"});
        PERFIS.put("roberto@exemplo.com", new String[] {"Olinda", "PE", "Veterinário"});
        PERFIS.put("henrique@exemplo.com", new String[] {"Fortaleza", "CE", null});
        PERFIS.put("sergio@exemplo.com", new String[] {"Salvador", "BA", null});
    }

    private final UsuarioRepository usuarioRepository;
    private final MentorRepository mentorRepository;

    public PerfilDosMentoresDemo(UsuarioRepository usuarioRepository, MentorRepository mentorRepository) {
        this.usuarioRepository = usuarioRepository;
        this.mentorRepository = mentorRepository;
    }

    @Override
    public void run(String... args) {
        int preenchidos = 0;
        for (var item : PERFIS.entrySet()) {
            var mentor = usuarioRepository.findByEmail(item.getKey())
                    .map(u -> u.getMentorId())
                    .flatMap(id -> id == null ? java.util.Optional.empty() : mentorRepository.findById(id))
                    .orElse(null);
            if (mentor == null || mentor.getCidade() != null) continue;
            String[] perfil = item.getValue();
            mentor.setCidade(perfil[0]);
            mentor.setEstado(perfil[1]);
            if (mentor.getCargoAtual() == null) mentor.setCargoAtual(perfil[2]);
            mentorRepository.save(mentor);
            preenchidos++;
        }
        if (preenchidos > 0) log.info("Cidade e cargo preenchidos em {} mentores de demonstração", preenchidos);
    }
}
