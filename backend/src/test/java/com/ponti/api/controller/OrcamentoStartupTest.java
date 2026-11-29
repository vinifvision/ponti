package com.ponti.api.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ponti.api.model.Mentor;
import com.ponti.api.model.OrcamentoSessao;
import com.ponti.api.model.Startup;
import com.ponti.api.model.Termos;
import com.ponti.api.model.Usuario;
import com.ponti.api.repository.MentorRepository;
import com.ponti.api.repository.StartupRepository;
import com.ponti.api.repository.UsuarioRepository;
import com.ponti.api.support.Login;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

// Orçamento por sessão da startup (o "investimento pretendido" do enunciado):
// cadastro, edição, validação, permissão e o selo "cabe no orçamento" na lista de mentores.
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class OrcamentoStartupTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired StartupRepository startupRepository;
    @Autowired MentorRepository mentorRepository;
    @Autowired UsuarioRepository usuarioRepository;

    ResultActions postJson(String url, Object corpo) throws Exception {
        return mockMvc.perform(post(url).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(corpo)));
    }

    ResultActions patchJson(String url, RequestPostProcessor login, Object corpo) throws Exception {
        return mockMvc.perform(patch(url).with(login).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(corpo)));
    }

    Map<String, Object> cadastro() {
        Map<String, Object> body = new HashMap<>();
        body.put("nome", "Orçamento Teste");
        body.put("areaAtuacao", "Fintech");
        body.put("sobre", "Startup criada para testar o orçamento por sessão.");
        body.put("email", "orcamento@teste.com");
        body.put("senha", "senhaSegura123");
        body.put("aceitouTermos", true);
        body.put("versaoTermos", Termos.VERSAO_ATUAL);
        return body;
    }

    Startup startup(String nome, OrcamentoSessao orcamento) {
        Startup s = new Startup();
        s.setNome(nome);
        s.setSegmento("Fintech");
        s.setOrcamentoSessao(orcamento);
        return startupRepository.save(s);
    }

    void mentor(String nome, String valor) {
        Mentor m = new Mentor();
        m.setNome(nome);
        m.setValorSessao(new BigDecimal(valor));
        m.setDuracaoSessaoMinutos(60);
        mentorRepository.save(m);
    }

    @Test
    void cadastroGravaOOrcamento() throws Exception {
        Map<String, Object> body = cadastro();
        body.put("orcamentoSessao", "DE_100_A_250");

        postJson("/auth/cadastro/startup", body).andExpect(status().isCreated());

        Usuario u = usuarioRepository.findByEmail("orcamento@teste.com").orElseThrow();
        Startup s = startupRepository.findById(u.getStartupId()).orElseThrow();
        assertThat(s.getOrcamentoSessao()).isEqualTo(OrcamentoSessao.DE_100_A_250);
    }

    @Test
    void cadastroSemOrcamentoContinuaFuncionando() throws Exception {
        postJson("/auth/cadastro/startup", cadastro()).andExpect(status().isCreated());

        Usuario u = usuarioRepository.findByEmail("orcamento@teste.com").orElseThrow();
        assertThat(startupRepository.findById(u.getStartupId()).orElseThrow().getOrcamentoSessao()).isNull();
    }

    @Test
    void faixaQueNaoExisteDa400() throws Exception {
        Map<String, Object> body = cadastro();
        body.put("orcamentoSessao", "R$ 3");
        postJson("/auth/cadastro/startup", body).andExpect(status().isBadRequest());

        Startup s = startup("Faixa Inválida", null);
        patchJson("/startups/" + s.getId(), Login.comoStartup(s.getId()), Map.of("orcamentoSessao", "MUITO"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void patchMudaMantemEApagaOOrcamento() throws Exception {
        Startup s = startup("Edita Orçamento", OrcamentoSessao.ATE_100);
        String url = "/startups/" + s.getId();

        patchJson(url, Login.comoStartup(s.getId()), Map.of("orcamentoSessao", "ACIMA_DE_250"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orcamentoSessao").value("ACIMA_DE_250"));

        // Mandar outro campo não apaga o orçamento
        patchJson(url, Login.comoStartup(s.getId()), Map.of("cidade", "Recife"))
                .andExpect(jsonPath("$.orcamentoSessao").value("ACIMA_DE_250"));

        patchJson(url, Login.comoStartup(s.getId()), Map.of("removerOrcamento", true))
                .andExpect(jsonPath("$.orcamentoSessao").doesNotExist());
    }

    @Test
    void outraContaNaoMudaOOrcamento() throws Exception {
        Startup s = startup("Dona do Orçamento", OrcamentoSessao.ATE_100);

        patchJson("/startups/" + s.getId(), Login.comoStartup(s.getId() + 999), Map.of("orcamentoSessao", "ACIMA_DE_250"))
                .andExpect(status().isForbidden());
        patchJson("/startups/" + s.getId(), Login.comoMentor(1L), Map.of("orcamentoSessao", "ACIMA_DE_250"))
                .andExpect(status().isForbidden());

        assertThat(startupRepository.findById(s.getId()).orElseThrow().getOrcamentoSessao())
                .isEqualTo(OrcamentoSessao.ATE_100);
    }

    @Test
    void listaDeMentoresDizQuemCabeNoOrcamento() throws Exception {
        Startup s = startup("Orçamento Médio", OrcamentoSessao.DE_100_A_250);
        mentor("Mentor Barato Orc", "80.00");
        mentor("Mentor No Limite Orc", "250.00");
        mentor("Mentor Caro Orc", "400.00");

        mockMvc.perform(get("/mentores/recomendados").with(Login.comoStartup(s.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.mentor.nome=='Mentor Barato Orc')].cabeNoOrcamento").value(true))
                .andExpect(jsonPath("$[?(@.mentor.nome=='Mentor No Limite Orc')].cabeNoOrcamento").value(true))
                .andExpect(jsonPath("$[?(@.mentor.nome=='Mentor Caro Orc')].cabeNoOrcamento").value(false));
    }

    @Test
    void semOrcamentoNaoMostraSelo() throws Exception {
        Startup s = startup("Sem Orçamento", null);
        mentor("Mentor Qualquer Orc", "150.00");

        mockMvc.perform(get("/mentores/recomendados").with(Login.comoStartup(s.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].cabeNoOrcamento").doesNotExist());
    }

    @Test
    void tetoDeCadaFaixa() {
        assertThat(OrcamentoSessao.ATE_100.comporta(new BigDecimal("100.00"))).isTrue();
        assertThat(OrcamentoSessao.ATE_100.comporta(new BigDecimal("100.01"))).isFalse();
        assertThat(OrcamentoSessao.DE_100_A_250.comporta(new BigDecimal("250"))).isTrue();
        assertThat(OrcamentoSessao.DE_100_A_250.comporta(new BigDecimal("251"))).isFalse();
        assertThat(OrcamentoSessao.ACIMA_DE_250.comporta(new BigDecimal("5000"))).isTrue();
        // Sessão sem preço (gratuita) cabe em qualquer faixa
        assertThat(OrcamentoSessao.ATE_100.comporta(null)).isTrue();
    }
}
