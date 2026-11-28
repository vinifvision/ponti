package com.ponti.api.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItems;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ponti.api.model.AcaoAuditoria;
import com.ponti.api.model.Agendamento;
import com.ponti.api.model.Startup;
import com.ponti.api.model.StatusAgendamento;
import com.ponti.api.model.StatusPagamento;
import com.ponti.api.repository.AgendamentoRepository;
import com.ponti.api.repository.StartupRepository;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import com.ponti.api.model.RegistroAuditoria;
import com.ponti.api.model.Termos;
import com.ponti.api.model.TipoUsuario;
import com.ponti.api.dto.UsuarioResumo;
import org.springframework.security.crypto.password.PasswordEncoder;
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
    @Autowired AgendamentoRepository agendamentoRepository;
    @Autowired StartupRepository startupRepository;
    @Autowired PasswordEncoder passwordEncoder;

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
    class BaixarMeusDados {

        Usuario cadastrar(String rota, Map<String, Object> body, String email) throws Exception {
            enviar(rota, body).andExpect(status().isCreated());
            return usuarioRepository.findByEmail(email).orElseThrow();
        }

        void agendar(Long startupId, Long mentorId) {
            Agendamento a = new Agendamento();
            a.setStartupId(startupId);
            a.setMentorId(mentorId);
            a.setInicio(LocalDateTime.now().plusDays(3));
            a.setFim(LocalDateTime.now().plusDays(3).plusHours(1));
            a.setValor(BigDecimal.ZERO);
            a.setStatus(StatusAgendamento.PENDENTE);
            a.setStatusPagamento(StatusPagamento.GRATUITA);
            agendamentoRepository.save(a);
        }

        @Test
        void startupBaixaOsPropriosDadosComAceiteEHistorico() throws Exception {
            Usuario usuario = cadastrar("/auth/cadastro/startup", AuthControllerTest.startupValida(), "contato@agrotech.com");

            mockMvc.perform(get("/conta/meus-dados").with(Login.comoStartup(usuario.getStartupId())))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Content-Disposition", containsString("ponti-meus-dados.json")))
                    .andExpect(header().string("Cache-Control", containsString("no-store")))
                    .andExpect(jsonPath("$.conta.email").value("contato@agrotech.com"))
                    .andExpect(jsonPath("$.conta.tipo").value("STARTUP"))
                    .andExpect(jsonPath("$.conta.termosVersao").value(Termos.VERSAO_ATUAL))
                    .andExpect(jsonPath("$.conta.senhaHash").doesNotExist())
                    .andExpect(jsonPath("$.perfil.id").value(usuario.getStartupId()))
                    .andExpect(jsonPath("$.perfil.nome").value("AgroTech Recife"))
                    .andExpect(jsonPath("$.contato.compartilharWhatsapp").value(false))
                    .andExpect(jsonPath("$.historico[*].acao", hasItems("ACEITAR_TERMOS", "BAIXAR_DADOS")))
                    .andExpect(jsonPath("$.historico[0].autorEmail").doesNotExist());

            assertThat(registros(usuario.getId(), AcaoAuditoria.BAIXAR_DADOS)).hasSize(1);
        }

        @Test
        void mentorBaixaOsDadosComOWhatsappPrivado() throws Exception {
            Usuario usuario = cadastrar("/auth/cadastro/mentor", AuthControllerTest.mentorValido(), "maria@email.com");

            mockMvc.perform(get("/conta/meus-dados").with(Login.comoMentor(usuario.getMentorId())))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.conta.tipo").value("MENTOR"))
                    .andExpect(jsonPath("$.perfil.nome").value("Maria Souza"))
                    .andExpect(jsonPath("$.contato.whatsapp").value("5581999998888"));
        }

        @Test
        void arquivoTrazSoAsMentoriasDaPropriaPessoa() throws Exception {
            Usuario startup = cadastrar("/auth/cadastro/startup", AuthControllerTest.startupValida(), "contato@agrotech.com");
            Usuario mentor = cadastrar("/auth/cadastro/mentor", AuthControllerTest.mentorValido(), "maria@email.com");
            Startup outra = new Startup();
            outra.setNome("Outra Startup");
            Long outraId = startupRepository.save(outra).getId();

            agendar(startup.getStartupId(), mentor.getMentorId());
            agendar(outraId, mentor.getMentorId());

            mockMvc.perform(get("/conta/meus-dados").with(Login.comoStartup(startup.getStartupId())))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.agendamentos", hasSize(1)))
                    .andExpect(jsonPath("$.agendamentos[0].startupId").value(startup.getStartupId()));

            // O mentor participou das duas
            mockMvc.perform(get("/conta/meus-dados").with(Login.comoMentor(mentor.getMentorId())))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.agendamentos", hasSize(2)));
        }

        @Test
        void adminNaoTemDadosDePerfilParaBaixar() throws Exception {
            mockMvc.perform(get("/conta/meus-dados").with(Login.comoAdmin(1L)))
                    .andExpect(status().isForbidden());
        }

        @Test
        void semLoginNaoBaixaNada() throws Exception {
            mockMvc.perform(get("/conta/meus-dados")).andExpect(status().isUnauthorized());
        }
    }

    @Nested
    class AceitePendente {

        // Conta criada antes do aceite existir (como as contas de demonstração)
        Usuario contaAntiga() {
            Startup s = new Startup();
            s.setNome("Startup Antiga");
            Long startupId = startupRepository.save(s).getId();
            Usuario u = new Usuario();
            u.setEmail("antiga@teste.com");
            u.setSenhaHash(passwordEncoder.encode("senhaSegura123"));
            u.setTipo(TipoUsuario.STARTUP);
            u.setStartupId(startupId);
            return usuarioRepository.save(u);
        }

        ResultActions login() throws Exception {
            return enviar("/auth/login", Map.of("email", "antiga@teste.com", "senha", "senhaSegura123"));
        }

        ResultActions aceitar(Long startupId, String versao) throws Exception {
            return mockMvc.perform(post("/conta/aceite-termos").with(Login.comoStartup(startupId))
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of("versaoTermos", versao))));
        }

        @Test
        void contaSemAceiteFicaPendenteNoLogin() throws Exception {
            contaAntiga();
            login().andExpect(status().isOk()).andExpect(jsonPath("$.usuario.termosPendentes").value(true));
        }

        @Test
        void aceiteResolveAPendenciaEFicaNaAuditoria() throws Exception {
            Usuario u = contaAntiga();

            aceitar(u.getStartupId(), Termos.VERSAO_ATUAL).andExpect(status().isNoContent());

            Usuario depois = usuarioRepository.findById(u.getId()).orElseThrow();
            assertThat(depois.getTermosVersao()).isEqualTo(Termos.VERSAO_ATUAL);
            assertThat(depois.getTermosAceitosEm()).isNotNull();
            assertThat(registros(u.getId(), AcaoAuditoria.ACEITAR_TERMOS)).hasSize(1);
            login().andExpect(jsonPath("$.usuario.termosPendentes").value(false));
        }

        @Test
        void aceitarDeNovoNaoDuplicaORegistro() throws Exception {
            Usuario u = contaAntiga();
            aceitar(u.getStartupId(), Termos.VERSAO_ATUAL).andExpect(status().isNoContent());
            aceitar(u.getStartupId(), Termos.VERSAO_ATUAL).andExpect(status().isNoContent());

            assertThat(registros(u.getId(), AcaoAuditoria.ACEITAR_TERMOS)).hasSize(1);
        }

        @Test
        void versaoAntigaNaoResolveAPendencia() throws Exception {
            Usuario u = contaAntiga();
            aceitar(u.getStartupId(), "0.9").andExpect(status().isBadRequest());

            assertThat(usuarioRepository.findById(u.getId()).orElseThrow().getTermosVersao()).isNull();
        }

        @Test
        void cadastroNovoNaoFicaPendente() throws Exception {
            enviar("/auth/cadastro/startup", AuthControllerTest.startupValida())
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.termosPendentes").value(false));
        }

        @Test
        void adminNuncaFicaPendente() {
            Usuario admin = new Usuario();
            admin.setTipo(TipoUsuario.ADMIN);
            assertThat(UsuarioResumo.de(admin, "Administrador").termosPendentes()).isFalse();
        }

        @Test
        void adminNaoUsaARotaDeAceite() throws Exception {
            mockMvc.perform(post("/conta/aceite-termos").with(Login.comoAdmin(1L))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of("versaoTermos", Termos.VERSAO_ATUAL))))
                    .andExpect(status().isForbidden());
        }

        @Test
        void semLoginNaoAceita() throws Exception {
            enviar("/conta/aceite-termos", Map.of("versaoTermos", Termos.VERSAO_ATUAL))
                    .andExpect(status().isUnauthorized());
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
