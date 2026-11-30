package com.ponti.api.config;

import com.ponti.api.model.FaseStartup;
import com.ponti.api.repository.MentorRepository;
import com.ponti.api.repository.UsuarioRepository;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

// Fases (Ideação, Validação, Operação) dos mentores de DEMONSTRAÇÃO, para o critério de estágio do match
// aparecer no pitch. Roda depois de todos os carregadores de demonstração e TODA vez que o app sobe,
// mesmo com o banco já carregado (como o do Supabase). Só preenche quem ainda está sem nenhuma fase:
// se o mentor já escolheu as fases dele pela tela, nada muda. Por isso pode rodar em todo deploy.
// A Fernanda fica de fora de propósito: jurídico serve em qualquer fase, e ela mostra a regra
// "critério sem dado sai da conta".
@Component
@Order(5)
@ConditionalOnProperty(name = "ponti.demo.completo", havingValue = "true", matchIfMissing = true)
public class FasesDosMentoresDemo implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(FasesDosMentoresDemo.class);

    // Escolhidas pela bio de cada mentor
    static final Map<String, Set<FaseStartup>> FASES = new LinkedHashMap<>();
    static {
        FASES.put("camila@exemplo.com", Set.of(FaseStartup.IDEACAO, FaseStartup.VALIDACAO));
        FASES.put("rafael@exemplo.com", Set.of(FaseStartup.VALIDACAO, FaseStartup.OPERACAO));
        FASES.put("beatriz@exemplo.com", Set.of(FaseStartup.VALIDACAO, FaseStartup.OPERACAO));
        FASES.put("thiago@exemplo.com", Set.of(FaseStartup.IDEACAO, FaseStartup.VALIDACAO));
        FASES.put("marcos@exemplo.com", Set.of(FaseStartup.VALIDACAO, FaseStartup.OPERACAO));
        FASES.put("anapaula@exemplo.com", Set.of(FaseStartup.IDEACAO, FaseStartup.VALIDACAO));
        FASES.put("diego@exemplo.com", Set.of(FaseStartup.IDEACAO, FaseStartup.VALIDACAO));
        FASES.put("patricia@exemplo.com", Set.of(FaseStartup.IDEACAO, FaseStartup.VALIDACAO));
        FASES.put("lucas@exemplo.com", Set.of(FaseStartup.IDEACAO, FaseStartup.VALIDACAO));
        FASES.put("juliana@exemplo.com", Set.of(FaseStartup.VALIDACAO));
        FASES.put("roberto@exemplo.com", Set.of(FaseStartup.IDEACAO, FaseStartup.VALIDACAO));
        FASES.put("henrique@exemplo.com", Set.of(FaseStartup.VALIDACAO));
        FASES.put("sergio@exemplo.com", Set.of(FaseStartup.OPERACAO));
    }

    private final UsuarioRepository usuarioRepository;
    private final MentorRepository mentorRepository;

    public FasesDosMentoresDemo(UsuarioRepository usuarioRepository, MentorRepository mentorRepository) {
        this.usuarioRepository = usuarioRepository;
        this.mentorRepository = mentorRepository;
    }

    @Override
    public void run(String... args) {
        int preenchidos = 0;
        for (var item : FASES.entrySet()) {
            var mentor = usuarioRepository.findByEmail(item.getKey())
                    .map(u -> u.getMentorId())
                    .flatMap(id -> id == null ? java.util.Optional.empty() : mentorRepository.findById(id))
                    .orElse(null);
            if (mentor == null || !mentor.getFases().isEmpty()) continue;
            mentor.setFases(ordenadas(item.getValue()));
            mentorRepository.save(mentor);
            preenchidos++;
        }
        if (preenchidos > 0) log.info("Fases preenchidas em {} mentores de demonstração", preenchidos);
    }

    // Mantém a ordem Ideação, Validação, Operação (Set.of não garante ordem)
    private static Set<FaseStartup> ordenadas(Set<FaseStartup> fases) {
        var resultado = new java.util.LinkedHashSet<FaseStartup>();
        for (FaseStartup f : FaseStartup.values()) if (fases.contains(f)) resultado.add(f);
        return resultado;
    }
}
