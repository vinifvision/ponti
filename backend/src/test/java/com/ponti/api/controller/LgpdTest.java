package com.ponti.api.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ponti.api.model.AcaoAuditoria;
import com.ponti.api.model.RegistroAuditoria;
import com.ponti.api.model.Termos;
import com.ponti.api.model.Usuario;
import com.ponti.api.repository.RegistroAuditoriaRepository;
import com.ponti.api.repository.UsuarioRepository;
import com.ponti.api.support.Login;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

// LGPD: aceite dos termos no cadastro, registro de auditoria das ações sensíveis e e-mail mascarado na exclusão.
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class LgpdTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired UsuarioRepository usuarioRepository;
    @Autowired RegistroAuditoriaRepository auditoriaRepository;

    ResultActions enviar(String rota, Map<String, Object> body) throws Exception {
        return mockMvc.perform(post(rota).contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    List<RegistroAuditoria> registros(Long usuarioId, AcaoAuditoria acao) {
        return auditoriaRepository.findByAlvoUsuarioIdOrderByCriadoEmDescIdDesc(usuarioId).stream()
                .filter(r -> r.getAcao() == acao).toList();
    }

    @Nested
    class AceiteDosTermos {

        @Test
        void cadastroDeStartupGuardaDataEVersaoDoAceiteENaAuditoria() throws Exception {
            enviar("/auth/cadastro/startup", AuthControllerTest.startupValida()).andExpect(status().isCreated());

            Usuario usuario = usuarioRepository.findByEmail("contato@agrotech.com").orElseThrow();
            assertThat(usuario.getTermosVersao()).isEqualTo(Termos.VERSAO_ATUAL);
            assertThat(usuario.getTermosAceitosEm()).isNotNull();

            List<RegistroAuditoria> aceites = registros(usuario.getId(), AcaoAuditoria.ACEITAR_TERMOS);
            assertThat(aceites).hasSize(1);
            assertThat(aceites.get(0).getAutorUsuarioId()).isEqualTo(usuario.getId());
            assertThat(aceites.get(0).getMotivo()).contains("versão " + Termos.VERSAO_ATUAL);
            assertThat(aceites.get(0).getCriadoEm()).isEqualTo(usuario.getTermosAceitosEm());
        }

        @Test
        void cadastroDeMentorGuardaOAceiteENaAuditoria() throws Exception {
            enviar("/auth/cadastro/mentor", AuthControllerTest.mentorValido()).andExpect(status().isCreated());

            Usuario usuario = usuarioRepository.findByEmail("maria@email.com").orElseThrow();
            assertThat(usuario.getTermosVersao()).isEqualTo(Termos.VERSAO_ATUAL);
            assertThat(registros(usuario.getId(), AcaoAuditoria.ACEITAR_TERMOS)).hasSize(1);
        }

        @Test
        void semOCampoDeAceiteOCadastroERecusado() throws Exception {
            Map<String, Object> body = AuthControllerTest.startupValida();
            body.remove("aceitouTermos");
            long antes = usuarioRepository.count();

            enviar("/auth/cadastro/startup", body)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.campos[0].campo").value("aceitouTermos"));
            assertThat(usuarioRepository.count()).isEqualTo(antes);
        }

        @Test
        void aceiteFalsoERecusado() throws Exception {
            Map<String, Object> body = AuthControllerTest.mentorValido();
            body.put("aceitouTermos", false);
            long antes = usuarioRepository.count();

            enviar("/auth/cadastro/mentor", body)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.campos[0].campo").value("aceitouTermos"));
            assertThat(usuarioRepository.count()).isEqualTo(antes);
        }

        @Test
        void versaoAntigaDosTermosERecusada() throws Exception {
            Map<String, Object> body = AuthControllerTest.startupValida();
            body.put("versaoTermos", "0.9");
            long antes = usuarioRepository.count();
            long registrosAntes = auditoriaRepository.count();

            enviar("/auth/cadastro/startup", body).andExpect(status().isBadRequest());
            assertThat(usuarioRepository.count()).isEqualTo(antes);
            assertThat(auditoriaRepository.count()).isEqualTo(registrosAntes);
        }

        @Test
        void semVersaoDosTermosERecusado() throws Exception {
            Map<String, Object> body = AuthControllerTest.mentorValido();
            body.remove("versaoTermos");

            enviar("/auth/cadastro/mentor", body)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.campos[0].campo").value("versaoTermos"));
        }

        @Test
        void respostaDoCadastroNaoExpoeOsCamposDoAceite() throws Exception {
            enviar("/auth/cadastro/startup", AuthControllerTest.startupValida())
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.termosVersao").doesNotExist())
                    .andExpect(jsonPath("$.termosAceitosEm").doesNotExist());
        }
    }

    @Nested
    class ExclusaoDeConta {

        @Test
        void exclusaoDaStartupFicaNaAuditoriaComEmailMascarado() throws Exception {
            enviar("/auth/cadastro/startup", AuthControllerTest.startupValida()).andExpect(status().isCreated());
            Usuario usuario = usuarioRepository.findByEmail("contato@agrotech.com").orElseThrow();

            mockMvc.perform(delete("/startups/" + usuario.getStartupId()).with(Login.comoStartup(usuario.getStartupId())))
                    .andExpect(status().isNoContent());

            assertThat(usuarioRepository.findById(usuario.getId())).isEmpty();
            List<RegistroAuditoria> exclusoes = registros(usuario.getId(), AcaoAuditoria.EXCLUIR_CONTA);
            assertThat(exclusoes).hasSize(1);
            assertThat(exclusoes.get(0).getAutorEmail()).isEqualTo("c***@agrotech.com");
            assertThat(exclusoes.get(0).getAlvoDescricao()).isEqualTo("Conta de startup");
        }

        @Test
        void exclusaoDoMentorFicaNaAuditoriaComEmailMascarado() throws Exception {
            enviar("/auth/cadastro/mentor", AuthControllerTest.mentorValido()).andExpect(status().isCreated());
            Usuario usuario = usuarioRepository.findByEmail("maria@email.com").orElseThrow();

            mockMvc.perform(delete("/mentores/" + usuario.getMentorId()).with(Login.comoMentor(usuario.getMentorId())))
                    .andExpect(status().isNoContent());

            assertThat(usuarioRepository.findById(usuario.getId())).isEmpty();
            List<RegistroAuditoria> exclusoes = registros(usuario.getId(), AcaoAuditoria.EXCLUIR_CONTA);
            assertThat(exclusoes).hasSize(1);
            assertThat(exclusoes.get(0).getAutorEmail()).isEqualTo("m***@email.com");
            assertThat(exclusoes.get(0).getAlvoDescricao()).isEqualTo("Conta de mentor");
        }

        @Test
        void outraPessoaNaoExcluiAContaENadaVaiParaAAuditoria() throws Exception {
            enviar("/auth/cadastro/startup", AuthControllerTest.startupValida()).andExpect(status().isCreated());
            Usuario usuario = usuarioRepository.findByEmail("contato@agrotech.com").orElseThrow();

            mockMvc.perform(delete("/startups/" + usuario.getStartupId()).with(Login.comoStartup(usuario.getStartupId() + 999)))
                    .andExpect(status().isForbidden());

            assertThat(usuarioRepository.findById(usuario.getId())).isPresent();
            assertThat(registros(usuario.getId(), AcaoAuditoria.EXCLUIR_CONTA)).isEmpty();
        }
    }

    @Nested
    class MascaraDoEmail {

        @Test
        void mostraSoAPrimeiraLetraEODominio() {
            assertThat(RegistroAuditoria.mascararEmail("vinicius@gmail.com")).isEqualTo("v***@gmail.com");
        }

        @Test
        void emailDeUmaLetraTambemFicaMascarado() {
            assertThat(RegistroAuditoria.mascararEmail("a@b.com")).isEqualTo("a***@b.com");
        }

        @Test
        void textoSemArrobaFicaTodoEscondido() {
            assertThat(RegistroAuditoria.mascararEmail("semarroba")).isEqualTo("***");
            assertThat(RegistroAuditoria.mascararEmail(null)).isNull();
        }
    }
}
