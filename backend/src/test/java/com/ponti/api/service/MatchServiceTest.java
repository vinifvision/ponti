package com.ponti.api.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.ponti.api.model.FaseStartup;
import com.ponti.api.model.OrcamentoSessao;
import com.ponti.api.model.Tema;
import com.ponti.api.service.MatchService.DadosMentor;
import com.ponti.api.service.MatchService.DadosStartup;
import java.math.BigDecimal;
import java.util.LinkedHashSet;
import java.util.Set;
import org.junit.jupiter.api.Test;

// Testes de unidade do cálculo do match: sem banco, só as contas.
// Nota-base: 75 pontos pelos temas cobertos + 25 pelo setor (metade se o mentor atende "todas as áreas").
// Nota final: nota-base vale 80, estágio 10 e valor 10; critério sem dado sai da conta.
class MatchServiceTest {

    static Set<Tema> temas(Tema... t) {
        return new LinkedHashSet<>(java.util.List.of(t));
    }

    @Test
    void cobreTodosOsTemasEOSetor_da100() {
        var r = MatchService.calcular(temas(Tema.VALIDACAO, Tema.PITCH), "PetTech",
                temas(Tema.PITCH, Tema.VALIDACAO, Tema.VENDAS), "Health-techs, PetTech", true);
        assertThat(r.pontos()).isEqualTo(100);
        assertThat(r.motivos()).contains("Conhece o setor PetTech");
        assertThat(r.motivos().get(0)).startsWith("Ajuda com Validação de ideia e Pitch e captação (2 de 2");
    }

    @Test
    void cobreDoisDeTresTemasESetor_da75() {
        var r = MatchService.calcular(temas(Tema.VALIDACAO, Tema.PITCH, Tema.TECNOLOGIA), "PetTech",
                temas(Tema.VALIDACAO, Tema.PITCH), "PetTech", true);
        assertThat(r.pontos()).isEqualTo(75); // 75 * 2/3 = 50, mais 25 do setor
        assertThat(r.motivos().get(0)).contains("2 de 3");
    }

    @Test
    void semTemaEmComumMasSetorCerto_da25() {
        var r = MatchService.calcular(temas(Tema.JURIDICO), "Fintech", temas(Tema.VENDAS), "Fintechs", true);
        assertThat(r.pontos()).isEqualTo(25);
        assertThat(r.motivos()).contains("Não atua nos temas que você escolheu");
    }

    @Test
    void mentorQueAtendeTodasAsAreasGanhaMetadeDoSetor() {
        var r = MatchService.calcular(temas(Tema.JURIDICO), "Fintech", temas(Tema.VENDAS), "Todas as áreas", true);
        assertThat(r.pontos()).isEqualTo(13); // 12,5 arredondado
        assertThat(r.motivos()).contains("Atende todos os setores");
    }

    @Test
    void semNecessidadesNaoHaCompatibilidadeEAvisaOQueFazer() {
        var r = MatchService.calcular(Set.of(), "PetTech", temas(Tema.PITCH), "PetTech", true);
        assertThat(r.pontos()).isEqualTo(25); // só o setor conta
        assertThat(r.motivos().get(0)).contains("Escolha os temas");
    }

    @Test
    void setorIgnoraAcentoMaiusculaEPlural() {
        assertThat(MatchService.afinidadeDeSetor("Health-tech", "SaaS, Health-techs")).isEqualTo(1.0);
        assertThat(MatchService.afinidadeDeSetor("Saúde", "saude")).isEqualTo(1.0);
        assertThat(MatchService.afinidadeDeSetor("Agritech", "Fintechs, SaaS")).isEqualTo(0.0);
        assertThat(MatchService.afinidadeDeSetor(null, "Fintechs")).isEqualTo(0.0);
        assertThat(MatchService.afinidadeDeSetor("Fintech", null)).isEqualTo(0.0);
    }

    @Test
    void textoParaOMentorFalaComOMentor() {
        var r = MatchService.calcular(temas(Tema.PITCH), "Fintech", temas(Tema.PITCH), "Fintechs", false);
        assertThat(r.pontos()).isEqualTo(100);
        assertThat(r.motivos().get(0)).startsWith("Precisa de ajuda com Pitch e captação");
        assertThat(r.motivos()).contains("Você atua no setor Fintech");
    }

    // ---------------------------------------------------------------- estágio e valor

    // Startup em Validação (nível 5), precisa de 3 temas, PetTech, orçamento até R$ 100
    static DadosStartup startupEmValidacao(OrcamentoSessao orcamento) {
        return new DadosStartup(temas(Tema.VALIDACAO, Tema.PITCH, Tema.TECNOLOGIA), "PetTech", 5, orcamento);
    }

    // Mentor que cobre 2 dos 3 temas e conhece PetTech: nota-base 75 (50 + 25)
    static DadosMentor mentor(Set<FaseStartup> fases, String valor) {
        return new DadosMentor(temas(Tema.VALIDACAO, Tema.PITCH), "PetTech", fases,
                valor == null ? null : new BigDecimal(valor));
    }

    @Test
    void estagioEValorBatem_somamOsDoisCriterios() {
        var r = MatchService.calcular(startupEmValidacao(OrcamentoSessao.ATE_100),
                mentor(Set.of(FaseStartup.VALIDACAO), "80"), true);
        // 75 x 0,8 = 60 da nota-base, +10 do estágio, +10 do valor = 80 de 100
        assertThat(r.pontos()).isEqualTo(80);
        assertThat(r.motivos()).contains("Acompanha startups em Validação", "Cabe no seu orçamento");
    }

    @Test
    void estagioEValorNaoBatem_baixamANota() {
        var r = MatchService.calcular(startupEmValidacao(OrcamentoSessao.ATE_100),
                mentor(Set.of(FaseStartup.OPERACAO), "150"), true);
        assertThat(r.pontos()).isEqualTo(60); // só os 60 da nota-base
        assertThat(r.motivos()).noneMatch(m -> m.contains("orçamento") || m.contains("Acompanha startups"));
    }

    @Test
    void semFasesESemOrcamento_ficaIgualANotaBase() {
        var r = MatchService.calcular(startupEmValidacao(null), mentor(Set.of(), "80"), true);
        assertThat(r.pontos()).isEqualTo(75);
    }

    @Test
    void startupSemQuestionarioDeMaturidade_estagioSaiDaConta() {
        var startup = new DadosStartup(temas(Tema.VALIDACAO, Tema.PITCH, Tema.TECNOLOGIA), "PetTech", null, null);
        var r = MatchService.calcular(startup, mentor(Set.of(FaseStartup.IDEACAO), "80"), true);
        assertThat(r.pontos()).isEqualTo(75);
    }

    @Test
    void soOValorEntra_notaRecalculadaSobreOsPesosQueSobram() {
        var r = MatchService.calcular(startupEmValidacao(OrcamentoSessao.ATE_100), mentor(null, "80"), true);
        // (60 + 10) de 90 possíveis = 77,8 -> 78
        assertThat(r.pontos()).isEqualTo(78);
    }

    @Test
    void semTemaEmComum_valorNaoContaMesmoCabendo() {
        var mentorSemTema = new DadosMentor(temas(Tema.JURIDICO), "PetTech", null, new BigDecimal("50"));
        var r = MatchService.calcular(startupEmValidacao(OrcamentoSessao.ATE_100), mentorSemTema, true);
        assertThat(r.pontos()).isEqualTo(25); // só o setor; o valor fica fora da conta
        assertThat(r.motivos()).doesNotContain("Cabe no seu orçamento");
    }

    @Test
    void semTemaEmComum_estagioNaoContaMesmoBatendo() {
        var mentorSemTema = new DadosMentor(temas(Tema.JURIDICO), "PetTech", Set.of(FaseStartup.VALIDACAO), null);
        var r = MatchService.calcular(startupEmValidacao(null), mentorSemTema, true);
        assertThat(r.pontos()).isEqualTo(25); // só o setor; o estágio fica fora da conta
        assertThat(r.motivos()).noneMatch(m -> m.contains("Acompanha startups"));
    }

    @Test
    void sessaoGratuitaCabeEmQualquerOrcamento() {
        var r = MatchService.calcular(startupEmValidacao(OrcamentoSessao.ATE_100), mentor(null, "0"), true);
        assertThat(r.motivos()).contains("Cabe no seu orçamento");
    }

    @Test
    void textoDeEstagioEValorParaOMentor() {
        var r = MatchService.calcular(startupEmValidacao(OrcamentoSessao.DE_100_A_250),
                mentor(Set.of(FaseStartup.VALIDACAO), "200"), false);
        assertThat(r.pontos()).isEqualTo(80);
        assertThat(r.motivos()).contains("Está em Validação, fase que você acompanha",
                "Sua sessão cabe no orçamento dela");
    }

    @Test
    void faseDeCadaNivelDeMaturidade() {
        assertThat(FaseStartup.doNivel(null)).isNull();
        assertThat(FaseStartup.doNivel(1)).isEqualTo(FaseStartup.IDEACAO);
        assertThat(FaseStartup.doNivel(3)).isEqualTo(FaseStartup.IDEACAO);
        assertThat(FaseStartup.doNivel(4)).isEqualTo(FaseStartup.VALIDACAO);
        assertThat(FaseStartup.doNivel(6)).isEqualTo(FaseStartup.VALIDACAO);
        assertThat(FaseStartup.doNivel(7)).isEqualTo(FaseStartup.OPERACAO);
        assertThat(FaseStartup.doNivel(9)).isEqualTo(FaseStartup.OPERACAO);
    }
}
