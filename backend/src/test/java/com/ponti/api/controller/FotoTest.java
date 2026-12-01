package com.ponti.api.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ponti.api.model.Mentor;
import com.ponti.api.model.Startup;
import com.ponti.api.repository.MentorRepository;
import com.ponti.api.repository.StartupRepository;
import com.ponti.api.support.Login;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

// Foto de perfil enviada como arquivo: envio, visualização pública, permissões e troca por link.
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class FotoTest {

    static final byte[] PNG = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3};
    static final byte[] JPG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 1, 2, 3};

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired MentorRepository mentorRepository;
    @Autowired StartupRepository startupRepository;

    Mentor mentor() {
        Mentor m = new Mentor();
        m.setNome("Mentora Foto");
        m.setValorSessao(new BigDecimal("100.00"));
        m.setDuracaoSessaoMinutos(60);
        return mentorRepository.save(m);
    }

    Startup startup() {
        Startup s = new Startup();
        s.setNome("Startup Foto");
        return startupRepository.save(s);
    }

    ResultActions enviar(String url, RequestPostProcessor login, String nome, byte[] conteudo) throws Exception {
        return mockMvc.perform(multipart(url).file(new MockMultipartFile("arquivo", nome, "image/png", conteudo)).with(login));
    }

    @Test
    void mentorEnviaAFotoEQualquerUmVe() throws Exception {
        Mentor m = mentor();

        enviar("/mentores/" + m.getId() + "/foto", Login.comoMentor(m.getId()), "eu.png", PNG)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fotoUrl").value(containsString("/fotos/mentores/" + m.getId() + "?v=")));

        Mentor salvo = mentorRepository.findById(m.getId()).orElseThrow();
        assertThat(salvo.getFotoArquivo()).startsWith("fotos/mentores/" + m.getId() + "/").endsWith(".png");
        assertThat(salvo.getFotoUrl()).contains("/fotos/mentores/" + m.getId());

        // Rota pública: sem login, redireciona para o link temporário do arquivo
        mockMvc.perform(get("/fotos/mentores/" + m.getId()))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", containsString("/arquivos-locais")));

        // O caminho do arquivo nunca sai na API
        mockMvc.perform(get("/mentores/" + m.getId()).with(Login.comoStartup(1L)))
                .andExpect(jsonPath("$.fotoArquivo").doesNotExist());
    }

    @Test
    void startupEnviaJpg() throws Exception {
        Startup s = startup();
        enviar("/startups/" + s.getId() + "/foto", Login.comoStartup(s.getId()), "logo.jpg", JPG)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fotoUrl").value(containsString("/fotos/startups/" + s.getId())));
        assertThat(startupRepository.findById(s.getId()).orElseThrow().getFotoArquivo()).endsWith(".jpg");
        mockMvc.perform(get("/fotos/startups/" + s.getId())).andExpect(status().isFound());
    }

    @Test
    void ninguemTrocaAFotoDeOutro() throws Exception {
        Mentor m = mentor();
        Startup s = startup();
        enviar("/mentores/" + m.getId() + "/foto", Login.comoMentor(m.getId() + 999), "a.png", PNG)
                .andExpect(status().isForbidden());
        enviar("/startups/" + s.getId() + "/foto", Login.comoStartup(s.getId() + 999), "a.png", PNG)
                .andExpect(status().isForbidden());
        assertThat(mentorRepository.findById(m.getId()).orElseThrow().getFotoArquivo()).isNull();
    }

    @Test
    void recusaArquivoQueNaoEImagemEImagemGrande() throws Exception {
        Mentor m = mentor();
        // Nome de imagem, conteúdo de texto
        enviar("/mentores/" + m.getId() + "/foto", Login.comoMentor(m.getId()), "falsa.png", "não sou imagem".getBytes())
                .andExpect(status().isBadRequest());

        byte[] grande = Arrays.copyOf(PNG, 2 * 1024 * 1024 + 1);
        enviar("/mentores/" + m.getId() + "/foto", Login.comoMentor(m.getId()), "grande.png", grande)
                .andExpect(status().isBadRequest());

        assertThat(mentorRepository.findById(m.getId()).orElseThrow().getFotoArquivo()).isNull();
    }

    @Test
    void trocarAFotoPorUmLinkApagaOArquivo() throws Exception {
        Mentor m = mentor();
        enviar("/mentores/" + m.getId() + "/foto", Login.comoMentor(m.getId()), "eu.png", PNG).andExpect(status().isOk());

        mockMvc.perform(patch("/mentores/" + m.getId()).with(Login.comoMentor(m.getId()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fotoUrl", "https://exemplo.com/eu.jpg"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fotoUrl").value("https://exemplo.com/eu.jpg"));

        assertThat(mentorRepository.findById(m.getId()).orElseThrow().getFotoArquivo()).isNull();
        mockMvc.perform(get("/fotos/mentores/" + m.getId())).andExpect(status().isNotFound());
    }

    @Test
    void salvarOPerfilSemMudarAFotoMantemOArquivo() throws Exception {
        Startup s = startup();
        String url = objectMapper.readTree(
                enviar("/startups/" + s.getId() + "/foto", Login.comoStartup(s.getId()), "logo.png", PNG)
                        .andReturn().getResponse().getContentAsString()).get("fotoUrl").asText();

        // O Editar perfil manda o fotoUrl de novo junto com os outros campos
        mockMvc.perform(patch("/startups/" + s.getId()).with(Login.comoStartup(s.getId()))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fotoUrl", url, "cidade", "Recife"))))
                .andExpect(status().isOk());

        assertThat(startupRepository.findById(s.getId()).orElseThrow().getFotoArquivo()).isNotNull();
    }

    @Test
    void semFotoOuTipoErradoDa404() throws Exception {
        Mentor m = mentor();
        mockMvc.perform(get("/fotos/mentores/" + m.getId())).andExpect(status().isNotFound());
        mockMvc.perform(get("/fotos/usuarios/" + m.getId())).andExpect(status().isNotFound());
    }
}
