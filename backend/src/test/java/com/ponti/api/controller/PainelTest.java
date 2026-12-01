package com.ponti.api.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.ponti.api.config.RelogioConfig;
import com.ponti.api.model.*;
import com.ponti.api.repository.*;
import com.ponti.api.support.Login;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

// Painel da tela Início (GET /conta/painel), com um cenário pequeno em que cada número foi conferido à mão.
// O banco é esvaziado no início de cada teste (dentro da transação, que é desfeita no fim).
//
// Cenário:
//   S1 pediu ao M1: uma mentoria realizada há 2 dias (nota 4) e outra confirmada daqui a 3 dias.
//      S1 está em acompanhamento com o M1. S1 pediu ao M2, que recusou. S1 convidou o M2, sem resposta.
//   S2 pediu ao M1: uma mentoria realizada há 40 dias (nota 5) e outra ainda sem resposta.
//      O M2 convidou a S2, sem resposta.
//   S3 acabou de se cadastrar e não fez nada.
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PainelTest {

    @Autowired MockMvc mockMvc;
    @Autowired UsuarioRepository usuarioRepository;
    @Autowired StartupRepository startupRepository;
    @Autowired MentorRepository mentorRepository;
    @Autowired ConviteRepository conviteRepository;
    @Autowired AgendamentoRepository agendamentoRepository;
    @Autowired AvaliacaoRepository avaliacaoRepository;
    @Autowired AcompanhamentoRepository acompanhamentoRepository;
    @Autowired AtividadeRepository atividadeRepository;
    @Autowired EntregaRepository entregaRepository;
    @Autowired MetaRepository metaRepository;
    @Autowired ComentarioRepository comentarioRepository;
    @Autowired DisponibilidadeRepository disponibilidadeRepository;
    @Autowired CertificacaoRepository certificacaoRepository;
    @Autowired AnexoRepository anexoRepository;
    @Autowired RegistroAuditoriaRepository auditoriaRepository;

    LocalDateTime agora = LocalDateTime.now(RelogioConfig.FUSO);
    Mentor m1, m2;
    Startup s1, s2, s3;
    Agendamento proximaDaS1;

    @BeforeEach
    void montarCenario() {
        comentarioRepository.deleteAll();
        anexoRepository.deleteAll();
        entregaRepository.deleteAll();
        atividadeRepository.deleteAll();
        metaRepository.deleteAll();
        acompanhamentoRepository.deleteAll();
        avaliacaoRepository.deleteAll();
        agendamentoRepository.deleteAll();
        conviteRepository.deleteAll();
        disponibilidadeRepository.deleteAll();
        certificacaoRepository.deleteAll();
        auditoriaRepository.deleteAll();
        usuarioRepository.deleteAll();
        startupRepository.deleteAll();
        mentorRepository.deleteAll();

        m1 = mentor("M1");
        m2 = mentor("M2");
        s1 = startup("S1");
        s2 = startup("S2");
        s3 = startup("S3");

        avaliar(sessao(s1, m1, agora.minusDays(2), StatusAgendamento.CONFIRMADO, diasAtras(4)), 4);
        proximaDaS1 = sessao(s1, m1, agora.plusDays(3), StatusAgendamento.CONFIRMADO, diasAtras(1));
        sessao(s1, m2, agora.plusDays(6), StatusAgendamento.RECUSADO, diasAtras(10));
        convite(s1, m2, TipoUsuario.STARTUP);
        acompanhamento(s1, m1);

        avaliar(sessao(s2, m1, agora.minusDays(40), StatusAgendamento.CONFIRMADO, diasAtras(45)), 5);
        sessao(s2, m1, agora.plusDays(5), StatusAgendamento.PENDENTE, diasAtras(1));
        convite(s2, m2, TipoUsuario.MENTOR);
    }

    ResultActions painel(RequestPostProcessor quem) throws Exception {
        return mockMvc.perform(get("/conta/painel").with(quem));
    }

    @Test
    void startupVeOsPropriosNumeros() throws Exception {
        painel(Login.comoStartup(s1.getId())).andExpect(status().isOk())
                .andExpect(jsonPath("$.perfil").value("STARTUP"))
                .andExpect(jsonPath("$.nome").value("S1"))
                .andExpect(jsonPath("$.interessesEnviados").value(4))   // 3 pedidos e 1 convite
                .andExpect(jsonPath("$.interessesRecebidos").value(0))
                .andExpect(jsonPath("$.esperandoSuaResposta").value(0))
                .andExpect(jsonPath("$.esperandoOutroLado").value(1))   // convite ao M2
                .andExpect(jsonPath("$.matches").value(2))
                .andExpect(jsonPath("$.conexoes").value(1))             // só o M1
                .andExpect(jsonPath("$.mentoriasRealizadas").value(1))
                .andExpect(jsonPath("$.proximaMentoria.agendamentoId").value(proximaDaS1.getId()))
                .andExpect(jsonPath("$.proximaMentoria.comQuem").value("M1"))
                .andExpect(jsonPath("$.acompanhamentosAtivos").value(1))
                .andExpect(jsonPath("$.notaMedia").doesNotExist())
                .andExpect(jsonPath("$.avaliacoes").value(0));
    }

    @Test
    void mentorVeOsPropriosNumeros() throws Exception {
        painel(Login.comoMentor(m1.getId())).andExpect(status().isOk())
                .andExpect(jsonPath("$.perfil").value("MENTOR"))
                .andExpect(jsonPath("$.nome").value("M1"))
                .andExpect(jsonPath("$.interessesEnviados").value(0))
                .andExpect(jsonPath("$.interessesRecebidos").value(4))  // 4 pedidos
                .andExpect(jsonPath("$.esperandoSuaResposta").value(1)) // pedido da S2
                .andExpect(jsonPath("$.esperandoOutroLado").value(0))
                .andExpect(jsonPath("$.matches").value(3))
                .andExpect(jsonPath("$.conexoes").value(2))             // S1 e S2
                .andExpect(jsonPath("$.mentoriasRealizadas").value(2))
                .andExpect(jsonPath("$.proximaMentoria.comQuem").value("S1"))
                .andExpect(jsonPath("$.acompanhamentosAtivos").value(1))
                .andExpect(jsonPath("$.notaMedia").value(4.5))
                .andExpect(jsonPath("$.avaliacoes").value(2));
    }

    @Test
    void graficoTemSeisMesesTerminandoNoAtual() throws Exception {
        String json = painel(Login.comoMentor(m1.getId())).andExpect(status().isOk())
                .andExpect(jsonPath("$.mentoriasPorMes.length()").value(6))
                .andExpect(jsonPath("$.mentoriasPorMes[5].mes").value(YearMonth.from(agora).toString()))
                .andReturn().getResponse().getContentAsString();
        List<Integer> quantidades = JsonPath.read(json, "$.mentoriasPorMes[*].quantidade");
        assertThat(quantidades.stream().mapToInt(Integer::intValue).sum()).isEqualTo(2);
    }

    // A rota não recebe id: cada perfil recebe só os próprios números, mesmo com os mesmos dados no banco
    @Test
    void cadaUmVeSoOsSeusNumeros() throws Exception {
        painel(Login.comoStartup(s2.getId())).andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("S2"))
                .andExpect(jsonPath("$.interessesEnviados").value(2))
                .andExpect(jsonPath("$.interessesRecebidos").value(1))   // convite do M2
                .andExpect(jsonPath("$.esperandoSuaResposta").value(1))
                .andExpect(jsonPath("$.esperandoOutroLado").value(1))    // pedido ao M1
                .andExpect(jsonPath("$.matches").value(1))
                .andExpect(jsonPath("$.mentoriasRealizadas").value(1))
                .andExpect(jsonPath("$.proximaMentoria").doesNotExist())
                .andExpect(jsonPath("$.acompanhamentosAtivos").value(0));

        painel(Login.comoMentor(m2.getId())).andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("M2"))
                .andExpect(jsonPath("$.interessesEnviados").value(1))    // convite à S2
                .andExpect(jsonPath("$.interessesRecebidos").value(2))   // pedido recusado e convite da S1
                .andExpect(jsonPath("$.esperandoSuaResposta").value(1))
                .andExpect(jsonPath("$.esperandoOutroLado").value(1))
                .andExpect(jsonPath("$.matches").value(0))
                .andExpect(jsonPath("$.notaMedia").doesNotExist());
    }

    @Test
    void contaNovaVemZeradaSemErro() throws Exception {
        String json = painel(Login.comoStartup(s3.getId())).andExpect(status().isOk())
                .andExpect(jsonPath("$.interessesEnviados").value(0))
                .andExpect(jsonPath("$.matches").value(0))
                .andExpect(jsonPath("$.mentoriasRealizadas").value(0))
                .andExpect(jsonPath("$.proximaMentoria").doesNotExist())
                .andExpect(jsonPath("$.mentoriasPorMes.length()").value(6))
                .andReturn().getResponse().getContentAsString();
        List<Integer> quantidades = JsonPath.read(json, "$.mentoriasPorMes[*].quantidade");
        assertThat(quantidades).containsOnly(0);
    }

    @Test
    void semLoginDa401() throws Exception {
        mockMvc.perform(get("/conta/painel")).andExpect(status().isUnauthorized());
    }

    @Test
    void adminDa403() throws Exception {
        painel(Login.comoAdmin(1L)).andExpect(status().isForbidden());
    }

    // ---------------------------------------------------------------- montagem do cenário

    Instant diasAtras(int dias) {
        return agora.minusDays(dias).atZone(RelogioConfig.FUSO).toInstant();
    }

    Mentor mentor(String nome) {
        Mentor m = new Mentor();
        m.setNome(nome);
        m.setEcossistemas("Saúde");
        m.setTemas(Set.of(Tema.MARKETING));
        m.setValorSessao(BigDecimal.ZERO);
        m.setDuracaoSessaoMinutos(60);
        return mentorRepository.save(m);
    }

    Startup startup(String nome) {
        Startup s = new Startup();
        s.setNome(nome);
        s.setSegmento("Fintech");
        s.setNecessidades(Set.of(Tema.MARKETING));
        return startupRepository.save(s);
    }

    Agendamento sessao(Startup s, Mentor m, LocalDateTime inicio, StatusAgendamento status, Instant pedidoEm) {
        Agendamento a = new Agendamento();
        a.setStartupId(s.getId());
        a.setMentorId(m.getId());
        a.setInicio(inicio);
        a.setFim(inicio.plusHours(1));
        a.setValor(BigDecimal.ZERO);
        a.setStatus(status);
        a.setStatusPagamento(StatusPagamento.GRATUITA);
        a.setCriadoEm(pedidoEm);
        if (status != StatusAgendamento.PENDENTE) a.setRespondidoEm(pedidoEm.plus(1, ChronoUnit.HOURS));
        return agendamentoRepository.save(a);
    }

    void convite(Startup s, Mentor m, TipoUsuario enviadoPor) {
        Convite c = new Convite();
        c.setStartupId(s.getId());
        c.setMentorId(m.getId());
        c.setEnviadoPor(enviadoPor);
        c.setStatus(StatusConvite.PENDENTE);
        c.setCriadoEm(diasAtras(2));
        conviteRepository.save(c);
    }

    void avaliar(Agendamento a, int nota) {
        Avaliacao av = new Avaliacao();
        av.setAgendamentoId(a.getId());
        av.setMentorId(a.getMentorId());
        av.setStartupId(a.getStartupId());
        av.setNota(nota);
        av.setCriadoEm(a.getFim().atZone(RelogioConfig.FUSO).toInstant());
        avaliacaoRepository.save(av);
    }

    void acompanhamento(Startup s, Mentor m) {
        Acompanhamento a = new Acompanhamento();
        a.setStartupId(s.getId());
        a.setMentorId(m.getId());
        a.setObjetivo("Objetivo de teste");
        a.setStatus(StatusAcompanhamento.ATIVO);
        a.setDataInicio(agora.toLocalDate().minusDays(10));
        a.setCriadoEm(diasAtras(11));
        acompanhamentoRepository.save(a);
    }
}
