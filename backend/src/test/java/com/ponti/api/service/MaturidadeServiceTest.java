package com.ponti.api.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.ponti.api.dto.QuestionarioMaturidade;
import com.ponti.api.dto.ResultadoMaturidade;
import com.ponti.api.model.FaixaFaturamento;
import com.ponti.api.model.Startup;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;

// Regra do nível de maturidade: mesma conta do front + prova obrigatória nos níveis 6 a 9.
class MaturidadeServiceTest {

    MaturidadeService service = new MaturidadeService();

    static List<Boolean> simAte(int quantidade) {
        return Collections.nCopies(quantidade, true);
    }

    static QuestionarioMaturidade todasAsProvas(List<Boolean> respostas) {
        return new QuestionarioMaturidade(respostas, "https://meu-mvp.com", "Piloto com a escola X", 25,
                FaixaFaturamento.ATE_10_MIL);
    }

    static QuestionarioMaturidade semProvas(List<Boolean> respostas) {
        return new QuestionarioMaturidade(respostas, null, null, null, null);
    }

    @Test
    void semRespostasFicaNoNivel1() {
        assertThat(service.nivelDasRespostas(List.of())).isEqualTo(1);
        assertThat(service.nivelDasRespostas(null)).isEqualTo(1);
    }

    @Test
    void primeiroNaoEncerraComoNoFront() {
        assertThat(service.nivelDasRespostas(List.of(true, true, false, true, true))).isEqualTo(3);
        assertThat(service.nivelDasRespostas(List.of(false, true))).isEqualTo(1);
        assertThat(service.nivelDasRespostas(simAte(8))).isEqualTo(9);
    }

    @Test
    void niveis2a5NaoPedemProva() {
        Startup s = new Startup();
        ResultadoMaturidade r = service.aplicar(s, semProvas(simAte(4)));
        assertThat(r.nivel()).isEqualTo(5);
        assertThat(r.provaFaltando()).isNull();
        assertThat(s.getEstagioMaturidade()).isEqualTo(5);
    }

    @Test
    void tudoSimSemProvaParaNo5() {
        Startup s = new Startup();
        ResultadoMaturidade r = service.aplicar(s, semProvas(simAte(8)));
        assertThat(r.nivel()).isEqualTo(5);
        assertThat(r.nivelDasRespostas()).isEqualTo(9);
        assertThat(r.provaFaltando()).isEqualTo("o link do protótipo ou MVP");
    }

    @Test
    void comTodasAsProvasChegaAo9() {
        Startup s = new Startup();
        ResultadoMaturidade r = service.aplicar(s, todasAsProvas(simAte(8)));
        assertThat(r.nivel()).isEqualTo(9);
        assertThat(r.provaFaltando()).isNull();
        assertThat(s.getLinkPrototipo()).isEqualTo("https://meu-mvp.com");
        assertThat(s.getOndeTestou()).isEqualTo("Piloto com a escola X");
        assertThat(s.getUsuariosAtivos()).isEqualTo(25);
        assertThat(s.getFaixaFaturamento()).isEqualTo(FaixaFaturamento.ATE_10_MIL);
    }

    @Test
    void textoEmBrancoNaoContaComoProva() {
        var q = new QuestionarioMaturidade(simAte(8), "https://meu-mvp.com", "   ", 25, FaixaFaturamento.ATE_10_MIL);
        ResultadoMaturidade r = service.aplicar(new Startup(), q);
        assertThat(r.nivel()).isEqualTo(6);
        assertThat(r.provaFaltando()).isEqualTo("onde e com quem a solução foi testada");
    }

    @Test
    void zeroUsuariosParaNo7() {
        var q = new QuestionarioMaturidade(simAte(8), "https://meu-mvp.com", "Piloto", 0, FaixaFaturamento.ATE_10_MIL);
        ResultadoMaturidade r = service.aplicar(new Startup(), q);
        assertThat(r.nivel()).isEqualTo(7);
        assertThat(r.provaFaltando()).isEqualTo("quantos usuários usam a solução hoje");
    }

    @Test
    void quemAindaNaoFaturaParaNo8() {
        var q = new QuestionarioMaturidade(simAte(8), "https://meu-mvp.com", "Piloto", 25, FaixaFaturamento.SEM_FATURAMENTO);
        Startup s = new Startup();
        ResultadoMaturidade r = service.aplicar(s, q);
        assertThat(r.nivel()).isEqualTo(8);
        assertThat(r.provaFaltando()).isEqualTo("a faixa de faturamento");
        assertThat(s.getFaixaFaturamento()).isNull();
    }

    @Test
    void provasDeNiveisNaoAlcancadosSaoApagadas() {
        Startup s = new Startup();
        service.aplicar(s, todasAsProvas(simAte(8)));

        // Refez o questionário e parou no nível 4: as provas antigas saem do perfil
        service.aplicar(s, todasAsProvas(List.of(true, true, true, false)));
        assertThat(s.getEstagioMaturidade()).isEqualTo(4);
        assertThat(s.getLinkPrototipo()).isNull();
        assertThat(s.getOndeTestou()).isNull();
        assertThat(s.getUsuariosAtivos()).isNull();
        assertThat(s.getFaixaFaturamento()).isNull();
    }
}
