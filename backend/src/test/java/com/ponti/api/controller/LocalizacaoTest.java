package com.ponti.api.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ponti.api.model.Mentor;
import com.ponti.api.model.Startup;
import com.ponti.api.model.Usuario;
import com.ponti.api.repository.MentorRepository;
import com.ponti.api.repository.StartupRepository;
import com.ponti.api.repository.UsuarioRepository;
import com.ponti.api.support.Login;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

// Localização (cidade e UF) da startup e do mentor, e cargo atual do mentor.
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class LocalizacaoTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired UsuarioRepository usuarioRepository;
    @Autowired MentorRepository mentorRepository;
    @Autowired StartupRepository startupRepository;

    ResultActions json(MockHttpServletRequestBuilder req, Object corpo) throws Exception {
        return mockMvc.perform(req.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(corpo)));
    }

    Mentor cadastrarMentor(Map<String, Object> extras) throws Exception {
        Map<String, Object> body = AuthControllerTest.mentorValido();
        body.putAll(extras);
        json(post("/auth/cadastro/mentor"), body).andExpect(status().isCreated());
        Usuario u = usuarioRepository.findByEmail((String) body.get("email")).orElseThrow();
        return mentorRepository.findById(u.getMentorId()).orElseThrow();
    }

    @Test
    void cadastroDoMentorGravaCidadeUfECargo() throws Exception {
        Mentor m = cadastrarMentor(Map.of("cidade", " Recife ", "estado", "pe", "cargoAtual", "Head de Produto"));

        assertThat(m.getCidade()).isEqualTo("Recife");
        assertThat(m.getEstado()).isEqualTo("PE");
        assertThat(m.getCargoAtual()).isEqualTo("Head de Produto");

        // O perfil público devolve os três campos
        mockMvc.perform(get("/mentores/" + m.getId()).with(Login.comoStartup(1L)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cidade").value("Recife"))
                .andExpect(jsonPath("$.estado").value("PE"))
                .andExpect(jsonPath("$.cargoAtual").value("Head de Produto"));
    }

    @Test
    void mentorSemLocalizacaoContinuaValido() throws Exception {
        Mentor m = cadastrarMentor(Map.of());
        assertThat(m.getCidade()).isNull();
        assertThat(m.getEstado()).isNull();
    }

    @Test
    void ufInvalidaERecusadaNoCadastroDoMentorEDaStartup() throws Exception {
        Map<String, Object> mentor = AuthControllerTest.mentorValido();
        mentor.put("estado", "XX");
        json(post("/auth/cadastro/mentor"), mentor)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos[0].campo").value("estado"));

        Map<String, Object> startup = AuthControllerTest.startupValida();
        startup.put("estado", "ZZ");
        json(post("/auth/cadastro/startup"), startup)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos[0].campo").value("estado"));
    }

    @Test
    void cadastroDaStartupGravaCidadeUfSiteEPitch() throws Exception {
        Map<String, Object> body = AuthControllerTest.startupValida();
        body.put("cidade", "Olinda");
        body.put("estado", "pe");
        body.put("site", "https://agrotech.com.br");
        body.put("videoPitchUrl", "https://www.youtube.com/watch?v=abc123");
        json(post("/auth/cadastro/startup"), body).andExpect(status().isCreated());

        Usuario u = usuarioRepository.findByEmail((String) body.get("email")).orElseThrow();
        Startup s = startupRepository.findById(u.getStartupId()).orElseThrow();
        assertThat(s.getCidade()).isEqualTo("Olinda");
        assertThat(s.getEstado()).isEqualTo("PE");
        assertThat(s.getSite()).isEqualTo("https://agrotech.com.br");
        assertThat(s.getVideoPitchUrl()).isEqualTo("https://www.youtube.com/watch?v=abc123");
    }

    @Test
    void mentorEditaEApagaLocalizacaoECargo() throws Exception {
        Mentor m = cadastrarMentor(Map.of("cidade", "Recife", "estado", "PE", "cargoAtual", "CTO"));

        json(patch("/mentores/" + m.getId()).with(Login.comoMentor(m.getId())),
                Map.of("cidade", "Salvador", "estado", "ba", "cargoAtual", "CEO"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cidade").value("Salvador"))
                .andExpect(jsonPath("$.estado").value("BA"))
                .andExpect(jsonPath("$.cargoAtual").value("CEO"));

        // "" apaga
        json(patch("/mentores/" + m.getId()).with(Login.comoMentor(m.getId())),
                Map.of("cidade", "", "estado", "", "cargoAtual", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cidade").doesNotExist())
                .andExpect(jsonPath("$.estado").doesNotExist())
                .andExpect(jsonPath("$.cargoAtual").doesNotExist());

        json(patch("/mentores/" + m.getId()).with(Login.comoMentor(m.getId())), Map.of("estado", "Pernambuco"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void outraPessoaNaoMudaALocalizacaoDoMentor() throws Exception {
        Mentor m = cadastrarMentor(Map.of("cidade", "Recife", "estado", "PE"));
        json(patch("/mentores/" + m.getId()).with(Login.comoMentor(m.getId() + 999)), Map.of("cidade", "Natal"))
                .andExpect(status().isForbidden());
        assertThat(mentorRepository.findById(m.getId()).orElseThrow().getCidade()).isEqualTo("Recife");
    }

    @Test
    void startupEditaUfEmMinusculaEApaga() throws Exception {
        Startup s = new Startup();
        s.setNome("Startup Teste");
        s = startupRepository.save(s);

        json(patch("/startups/" + s.getId()).with(Login.comoStartup(s.getId())), Map.of("estado", "pe"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("PE"));
        json(patch("/startups/" + s.getId()).with(Login.comoStartup(s.getId())), Map.of("estado", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").doesNotExist());
        json(patch("/startups/" + s.getId()).with(Login.comoStartup(s.getId())), Map.of("estado", "XX"))
                .andExpect(status().isBadRequest());
    }
}
