package com.ponti.api.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.ponti.api.config.FasesDosMentoresDemo;
import com.ponti.api.dto.MentorRecomendado;
import com.ponti.api.dto.StartupRecomendada;
import com.ponti.api.model.FaseStartup;
import com.ponti.api.model.Mentor;
import com.ponti.api.repository.MentorRepository;
import com.ponti.api.repository.UsuarioRepository;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

// CASOS DE EXEMPLO que provam o match, com as startups e os mentores dos dados de demonstração.
// Cada número foi calculado à mão antes (ver evidencias-testes-match.md no projeto):
//   nota-base = 75 x (temas da startup que o mentor cobre / temas da startup)
//             + 25 se o mentor conhece o setor (12,5 se atende "todas as áreas")
//   compatibilidade = nota-base x 0,8 (+10 se a fase bate, +10 se a sessão cabe no orçamento),
//                     dividida pelos pesos que entraram (80, 90 ou 100). Critério sem dado sai da conta,
//                     e estágio e valor só entram quando há pelo menos um tema em comum.
// Fases dos mentores: FasesDosMentoresDemo. Fase das startups: SaúdeAgora, PetCare, Marés Limpas e
// Pesca Viva estão em Ideação (nível 1 ou 2); a FinFácil está em Validação (nível 4).
// Aqui só conferimos a compatibilidade e os motivos. A ORDEM da lista também depende de agenda,
// nota e atividade (RankingMentores), então não é travada nestes testes.
// Banco separado, para os dados de demonstração não aparecerem nos outros testes.
@SpringBootTest(properties = {"ponti.demo.completo=true", "spring.datasource.url=jdbc:h2:mem:ponti-casos-match"})
class CasosDeMatchTest {

    @Autowired MatchService matchService;
    @Autowired UsuarioRepository usuarioRepository;
    @Autowired MentorRepository mentorRepository;
    @Autowired FasesDosMentoresDemo fasesDosMentoresDemo;

    // Caso 1: SaúdeAgora (Health-tech, Ideação, sem orçamento; precisa de Validação e Jurídico)
    @Test
    void saudeAgoraTemMatchPerfeitoComPatricia() {
        List<MentorRecomendado> lista = mentoresDa("saudeagora@exemplo.com");

        MentorRecomendado patricia = mentor(lista, "Patrícia Nunes");
        assertThat(patricia.compatibilidade()).isEqualTo(100);
        // Cobre os 2 temas e conhece o setor, mesmo escrito diferente ("Health-tech" x "Health-techs")
        assertThat(patricia.motivos()).anyMatch(m -> m.contains("2 de 2 temas"));
        assertThat(patricia.motivos()).contains("Conhece o setor Health-tech", "Acompanha startups em Ideação");
        assertThat(maiorCompatibilidade(lista).mentor().nome()).isEqualTo("Patrícia Nunes");

        // Juliana e Roberto têm a mesma nota-base (63: 1 de 2 temas + setor). A fase desempata:
        // Juliana só acompanha Validação: 50,4 de 90 = 56 (o estágio tira pontos)
        MentorRecomendado juliana = mentor(lista, "Juliana G.");
        assertThat(juliana.compatibilidade()).isEqualTo(56);
        assertThat(juliana.motivos()).doesNotContain("Acompanha startups em Ideação");
        // Roberto acompanha Ideação: (50,4 + 10) de 90 = 67 (o estágio soma pontos)
        MentorRecomendado roberto = mentor(lista, "Roberto");
        assertThat(roberto.compatibilidade()).isEqualTo(67);
        assertThat(roberto.motivos()).contains("Acompanha startups em Ideação");
        // Fernanda não escolheu fases: o estágio sai da conta e fica a nota-base (37,5 + 12,5 = 50)
        assertThat(mentor(lista, "Fernanda Rocha").compatibilidade()).isEqualTo(50);
        // Sem tema em comum, nem estágio nem valor contam
        MentorRecomendado henrique = mentor(lista, "Henrique Bastos");
        assertThat(henrique.compatibilidade()).isZero();
        assertThat(henrique.motivos()).contains("Não atua nos temas que você escolheu");
    }

    // Caso 2: Marés Limpas (Impacto social, Ideação, orçamento acima de R$ 250; precisa de Validação e Finanças),
    // nos dois sentidos
    @Test
    void maresLimpasELucasCombinamDosDoisLados() {
        List<MentorRecomendado> lista = mentoresDa("mareslimpas@exemplo.com");
        assertThat(mentor(lista, "Lucas Ferraz").compatibilidade()).isEqualTo(100);
        // Nota-base 63 (Validação + setor); acompanha Ideação e a sessão gratuita cabe no orçamento:
        // (50,4 + 10 + 10) de 100 = 70
        assertThat(mentor(lista, "Ana Paula Souza").compatibilidade()).isEqualTo(70);

        // Do lado do mentor: as duas startups de impacto que precisam de Validação e Finanças vêm primeiro
        Long lucas = usuarioRepository.findByEmail("lucas@exemplo.com").orElseThrow().getMentorId();
        List<StartupRecomendada> startups = matchService.startupsParaMentor(lucas);
        assertThat(startups.get(0).startup().getNome()).isEqualTo("Marés Limpas");
        assertThat(startups.get(0).compatibilidade()).isEqualTo(100);
        assertThat(startups.get(0).motivos()).contains("Você atua no setor Impacto social");
        assertThat(startups.get(1).startup().getNome()).isEqualTo("Pesca Viva");
        assertThat(startups.get(1).compatibilidade()).isEqualTo(100);
    }

    // Caso 3: PetCare (PetTech, Ideação, orçamento de R$ 100 a R$ 250; precisa de Validação, Pitch e Tecnologia).
    // Ninguém cobre os 3 temas
    @Test
    void petCareRecebeAMelhorOpcaoParcialSemInventarMatchPerfeito() {
        List<MentorRecomendado> lista = mentoresDa("petcare@exemplo.com");

        assertThat(lista).allMatch(m -> m.compatibilidade() < 100);
        MentorRecomendado juliana = mentor(lista, "Juliana G.");
        // Nota-base 75 (2 de 3 temas + setor); só acompanha Validação, mas a sessão cabe no orçamento:
        // (60 + 0 + 10) de 100 = 70. Ainda é a maior (Roberto e Patrícia ficam com 60)
        assertThat(juliana.compatibilidade()).isEqualTo(70);
        assertThat(juliana.motivos()).anyMatch(m -> m.contains("2 de 3 temas"));
        assertThat(maiorCompatibilidade(lista).mentor().nome()).isEqualTo("Juliana G.");

        // Atende "todas as áreas": ganha metade dos pontos de setor (25 + 12,5 = 37,5, nota-base 38).
        // Acompanha Ideação e a sessão gratuita cabe no orçamento: (30,4 + 10 + 10) de 100 = 50,4, arredonda para 50
        MentorRecomendado lucas = mentor(lista, "Lucas Ferraz");
        assertThat(lucas.compatibilidade()).isEqualTo(50);
        assertThat(lucas.motivos()).contains("Atende todos os setores");
        // Nenhum tema nem setor em comum. A sessão de R$ 90 cabe no orçamento, mas sem tema em comum
        // o valor não conta: continua 0
        MentorRecomendado beatriz = mentor(lista, "Beatriz Lins");
        assertThat(beatriz.compatibilidade()).isZero();
        assertThat(beatriz.motivos()).doesNotContain("Cabe no seu orçamento");
    }

    // Caso 4: FinFácil (Fintech, Validação, orçamento de R$ 100 a R$ 250; precisa de Pitch e Marketing).
    // Cobrir os temas pesa mais que o setor
    @Test
    void finFacilTemasPesamMaisQueSetor() {
        List<MentorRecomendado> lista = mentoresDa("finfacil@exemplo.com");

        // Henrique cobre os 2 temas, mas não conhece Fintech: nota-base 75 + 0.
        // Acompanha Validação e a sessão de R$ 140 cabe no orçamento: (60 + 10 + 10) de 100 = 80
        MentorRecomendado henrique = mentor(lista, "Henrique Bastos");
        assertThat(henrique.compatibilidade()).isEqualTo(80);
        assertThat(henrique.motivos()).contains("Acompanha startups em Validação");
        // Rafael conhece Fintech, mas cobre só Pitch: 37,5 + 25 = 62,5, nota-base 63.
        // Acompanha Validação e a sessão de R$ 250 cabe: (50,4 + 10 + 10) de 100 = 70. Continua abaixo do Henrique
        MentorRecomendado rafael = mentor(lista, "Rafael Monteiro");
        assertThat(rafael.compatibilidade()).isEqualTo(70);
        assertThat(rafael.motivos()).contains("Cabe no seu orçamento", "Acompanha startups em Validação");
        assertThat(rafael.motivos()).contains("Conhece o setor Fintech");
    }

    // Caso 5: FinFácil x Camila. Conhecer o setor sozinho não basta
    @Test
    void setorSozinhoNaoBasta() {
        MentorRecomendado camila = mentor(mentoresDa("finfacil@exemplo.com"), "Camila Andrade");

        // Só o setor: 25. Camila acompanha Validação (a fase da FinFácil) e a sessão de R$ 180 cabe no
        // orçamento, mas sem tema em comum nem o estágio nem o valor contam
        assertThat(camila.compatibilidade()).isEqualTo(25);
        assertThat(camila.motivos()).doesNotContain("Cabe no seu orçamento", "Acompanha startups em Validação");
        assertThat(camila.motivos()).contains("Não atua nos temas que você escolheu", "Conhece o setor Fintech");
    }

    // Fases dos mentores de demonstração: preenchidas pela bio, e quem já escolheu as próprias não é mexido
    @Test
    void fasesDeDemonstracaoNaoSobrescrevemAsQueOMentorEscolheu() {
        assertThat(fasesDe("juliana@exemplo.com")).containsExactlyInAnyOrder(FaseStartup.VALIDACAO);
        assertThat(fasesDe("roberto@exemplo.com")).containsExactlyInAnyOrder(FaseStartup.IDEACAO, FaseStartup.VALIDACAO);
        assertThat(fasesDe("fernanda@exemplo.com")).isEmpty();

        // O Thiago troca as fases pela tela; no próximo deploy o carregador roda de novo e não mexe nelas
        Mentor thiago = mentorDe("thiago@exemplo.com");
        Set<FaseStartup> originais = new java.util.LinkedHashSet<>(thiago.getFases());
        try {
            thiago.setFases(Set.of(FaseStartup.OPERACAO));
            mentorRepository.save(thiago);
            fasesDosMentoresDemo.run();
            assertThat(fasesDe("thiago@exemplo.com")).containsExactlyInAnyOrder(FaseStartup.OPERACAO);
        } finally {
            Mentor t = mentorDe("thiago@exemplo.com");
            t.setFases(originais);
            mentorRepository.save(t);
        }
    }

    // ---------------------------------------------------------------- apoio

    private Mentor mentorDe(String email) {
        Long id = usuarioRepository.findByEmail(email).orElseThrow().getMentorId();
        return mentorRepository.findById(id).orElseThrow();
    }

    private Set<FaseStartup> fasesDe(String email) {
        return mentorDe(email).getFases();
    }


    private List<MentorRecomendado> mentoresDa(String email) {
        Long startupId = usuarioRepository.findByEmail(email).orElseThrow().getStartupId();
        return matchService.mentoresParaStartup(startupId);
    }

    private static MentorRecomendado mentor(List<MentorRecomendado> lista, String nome) {
        return lista.stream().filter(m -> m.mentor().nome().equals(nome)).findFirst().orElseThrow();
    }

    private static MentorRecomendado maiorCompatibilidade(List<MentorRecomendado> lista) {
        return lista.stream().max(Comparator.comparingInt(MentorRecomendado::compatibilidade)).orElseThrow();
    }
}
