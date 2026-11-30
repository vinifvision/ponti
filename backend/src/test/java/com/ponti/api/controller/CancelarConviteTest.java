package com.ponti.api.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ponti.api.model.Mentor;
import com.ponti.api.model.Startup;
import com.ponti.api.repository.ConviteRepository;
import com.ponti.api.repository.MentorRepository;
import com.ponti.api.repository.StartupRepository;
import com.ponti.api.support.Login;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

// Cancelar convite (DELETE /convites/{id}): só quem enviou, só enquanto está PENDENTE,
// e depois de cancelar o par startup + mentor pode receber um convite novo.
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class CancelarConviteTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired StartupRepository startupRepository;
    @Autowired MentorRepository mentorRepository;
    @Autowired ConviteRepository conviteRepository;

    Long startupId;
    Long mentorId;

    @BeforeEach
    void criarPar() {
        Startup s = new Startup();
        s.setNome("Startup do Teste");
        startupId = startupRepository.save(s).getId();
        Mentor m = new Mentor();
        m.setNome("Mentor do Teste");
        mentorId = mentorRepository.save(m).getId();
    }

    // O mentor convida a startup (o fluxo usado nas "sugestões")
    Long mentorConvida() throws Exception {
        return enviar(Login.comoMentor(mentorId), "MENTOR");
    }

    Long startupConvida() throws Exception {
        return enviar(Login.comoStartup(startupId), "STARTUP");
    }

    Long enviar(RequestPostProcessor quem, String enviadoPor) throws Exception {
        String json = mockMvc.perform(post("/convites").with(quem)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                Map.of("startupId", startupId, "mentorId", mentorId, "enviadoPor", enviadoPor))))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(json).get("id").asLong();
    }

    @Test
    void mentorQueEnviouCancelaEOConviteSome() throws Exception {
        Long id = mentorConvida();

        mockMvc.perform(delete("/convites/" + id).with(Login.comoMentor(mentorId)))
                .andExpect(status().isNoContent());

        assertThat(conviteRepository.existsById(id)).isFalse();
    }

    @Test
    void startupQueEnviouTambemPodeCancelar() throws Exception {
        Long id = startupConvida();

        mockMvc.perform(delete("/convites/" + id).with(Login.comoStartup(startupId)))
                .andExpect(status().isNoContent());

        assertThat(conviteRepository.existsById(id)).isFalse();
    }

    @Test
    void depoisDeCancelarDaParaConvidarDeNovo() throws Exception {
        Long id = mentorConvida();
        mockMvc.perform(delete("/convites/" + id).with(Login.comoMentor(mentorId)))
                .andExpect(status().isNoContent());

        Long novo = mentorConvida();

        assertThat(novo).isNotEqualTo(id);
        assertThat(conviteRepository.existsByStartupIdAndMentorId(startupId, mentorId)).isTrue();
    }

    // Segurança: quem recebeu o convite pode recusar, mas não cancelar
    @Test
    void quemRecebeuNaoPodeCancelar() throws Exception {
        Long id = mentorConvida();

        mockMvc.perform(delete("/convites/" + id).with(Login.comoStartup(startupId)))
                .andExpect(status().isForbidden());

        assertThat(conviteRepository.existsById(id)).isTrue();
    }

    // Segurança: outro mentor, que não tem nada a ver com o convite, também não pode
    @Test
    void outroMentorNaoPodeCancelar() throws Exception {
        Long id = mentorConvida();
        Mentor outro = new Mentor();
        outro.setNome("Outro Mentor");
        Long outroId = mentorRepository.save(outro).getId();

        mockMvc.perform(delete("/convites/" + id).with(Login.comoMentor(outroId)))
                .andExpect(status().isForbidden());

        assertThat(conviteRepository.existsById(id)).isTrue();
    }

    @Test
    void semLoginNaoPodeCancelar() throws Exception {
        Long id = mentorConvida();

        mockMvc.perform(delete("/convites/" + id)).andExpect(status().isUnauthorized());

        assertThat(conviteRepository.existsById(id)).isTrue();
    }

    @Test
    void naoCancelaConviteJaRespondido() throws Exception {
        Long id = mentorConvida();
        mockMvc.perform(post("/convites/" + id + "/aceitar").with(Login.comoStartup(startupId)))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/convites/" + id).with(Login.comoMentor(mentorId)))
                .andExpect(status().isConflict());

        assertThat(conviteRepository.existsById(id)).isTrue();
    }

    @Test
    void conviteInexistenteDa404() throws Exception {
        mockMvc.perform(delete("/convites/999999").with(Login.comoMentor(mentorId)))
                .andExpect(status().isNotFound());
    }
}
