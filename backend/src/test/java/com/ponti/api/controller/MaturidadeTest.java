package com.ponti.api.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ponti.api.model.Startup;
import com.ponti.api.repository.StartupRepository;
import com.ponti.api.support.Login;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

// Questionário de maturidade pela API: o servidor calcula o nível e ninguém grava o nível "na mão".
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class MaturidadeTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired StartupRepository startupRepository;

    ResultActions enviar(MockHttpServletRequestBuilder req, Object corpo) throws Exception {
        return mockMvc.perform(req.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(corpo)));
    }

    Startup startupNoNivel(int nivel) {
        Startup s = new Startup();
        s.setNome("Startup Teste");
        s.setEstagioMaturidade(nivel);
        return startupRepository.save(s);
    }

    Map<String, Object> tudoSimComProvas() {
        Map<String, Object> q = new HashMap<>();
        q.put("respostas", Collections.nCopies(8, true));
        q.put("linkPrototipo", "https://meu-mvp.com");
        q.put("ondeTestou", "Piloto com a escola X");
        q.put("usuariosAtivos", 25);
        q.put("faixaFaturamento", "ATE_10_MIL");
        return q;
    }

    int nivelNoBanco(Startup s) {
        return startupRepository.findById(s.getId()).orElseThrow().getEstagioMaturidade();
    }

    @Test
    void startupGravaONivelCalculadoPeloServidor() throws Exception {
        Startup s = startupNoNivel(1);
        enviar(put("/startups/" + s.getId() + "/maturidade").with(Login.comoStartup(s.getId())), tudoSimComProvas())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nivel").value(9))
                .andExpect(jsonPath("$.provaFaltando").doesNotExist());
        assertThat(nivelNoBanco(s)).isEqualTo(9);
    }

    @Test
    void semProvaONivelParaNo5() throws Exception {
        Startup s = startupNoNivel(1);
        enviar(put("/startups/" + s.getId() + "/maturidade").with(Login.comoStartup(s.getId())),
                Map.of("respostas", Collections.nCopies(8, true)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nivel").value(5))
                .andExpect(jsonPath("$.nivelDasRespostas").value(9))
                .andExpect(jsonPath("$.provaFaltando").value("o link do protótipo ou MVP"));
        assertThat(nivelNoBanco(s)).isEqualTo(5);
    }

    @Test
    void provasAparecemNoPerfil() throws Exception {
        Startup s = startupNoNivel(1);
        enviar(put("/startups/" + s.getId() + "/maturidade").with(Login.comoStartup(s.getId())), tudoSimComProvas())
                .andExpect(status().isOk());
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .get("/startups/" + s.getId()).with(Login.comoMentor(1L)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.linkPrototipo").value("https://meu-mvp.com"))
                .andExpect(jsonPath("$.faixaFaturamento").value("ATE_10_MIL"));
    }

    @Test
    void outraStartupNaoMexeNoNivel() throws Exception {
        Startup s = startupNoNivel(2);
        Startup outra = startupNoNivel(1);
        enviar(put("/startups/" + s.getId() + "/maturidade").with(Login.comoStartup(outra.getId())), tudoSimComProvas())
                .andExpect(status().isForbidden());
        assertThat(nivelNoBanco(s)).isEqualTo(2);
    }

    @Test
    void mentorNaoMexeNoNivelDaStartup() throws Exception {
        Startup s = startupNoNivel(2);
        enviar(put("/startups/" + s.getId() + "/maturidade").with(Login.comoMentor(1L)), tudoSimComProvas())
                .andExpect(status().isForbidden());
        assertThat(nivelNoBanco(s)).isEqualTo(2);
    }

    @Test
    void linkQueNaoEhHttpEhRecusado() throws Exception {
        Startup s = startupNoNivel(2);
        Map<String, Object> q = tudoSimComProvas();
        q.put("linkPrototipo", "javascript:alert(1)");
        enviar(put("/startups/" + s.getId() + "/maturidade").with(Login.comoStartup(s.getId())), q)
                .andExpect(status().isBadRequest());
        assertThat(nivelNoBanco(s)).isEqualTo(2);
    }

    @Test
    void patchDoPerfilIgnoraONivelEnviado() throws Exception {
        Startup s = startupNoNivel(2);
        enviar(patch("/startups/" + s.getId()).with(Login.comoStartup(s.getId())),
                Map.of("estagioMaturidade", 9, "cidade", "Recife"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estagioMaturidade").value(2))
                .andExpect(jsonPath("$.cidade").value("Recife"));
        assertThat(nivelNoBanco(s)).isEqualTo(2);
    }

    @Test
    void putDoPerfilIgnoraONivelEAsProvasEnviadas() throws Exception {
        Startup s = startupNoNivel(2);
        enviar(put("/startups/" + s.getId()).with(Login.comoStartup(s.getId())),
                Map.of("nome", "Startup Teste", "estagioMaturidade", 9, "linkPrototipo", "https://falso.com",
                        "faixaFaturamento", "ACIMA_DE_10_MIL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estagioMaturidade").value(2));
        Startup salva = startupRepository.findById(s.getId()).orElseThrow();
        assertThat(salva.getEstagioMaturidade()).isEqualTo(2);
        assertThat(salva.getLinkPrototipo()).isNull();
        assertThat(salva.getFaixaFaturamento()).isNull();
    }
}
