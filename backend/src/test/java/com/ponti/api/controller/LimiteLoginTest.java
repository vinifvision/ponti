package com.ponti.api.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ponti.api.config.DadosIniciais;
import com.ponti.api.model.AcaoAuditoria;
import com.ponti.api.model.RegistroAuditoria;
import com.ponti.api.model.Usuario;
import com.ponti.api.repository.RegistroAuditoriaRepository;
import com.ponti.api.repository.UsuarioRepository;
import com.ponti.api.service.LoginService;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

// TESTE DE INTEGRAÇÃO do limite de tentativas de login (proteção contra quem tenta adivinhar a senha)
// e do registro das senhas erradas na auditoria (LOGIN_FALHOU).
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class LimiteLoginTest {

    static final String EMAIL = "petcare@exemplo.com";
    static final String SENHA = DadosIniciais.SENHA_EXEMPLO;

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired UsuarioRepository usuarioRepository;
    @Autowired RegistroAuditoriaRepository auditoriaRepository;
    @Autowired Clock relogio;

    Usuario petcare;

    @BeforeEach
    void carregar() {
        petcare = usuarioRepository.findByEmail(EMAIL).orElseThrow();
    }

    ResultActions login(String email, String senha) throws Exception {
        return mockMvc.perform(post("/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("email", email, "senha", senha))));
    }

    void errarSenha(int vezes) throws Exception {
        for (int i = 0; i < vezes; i++) {
            login(EMAIL, "senha-errada-" + i).andExpect(status().isUnauthorized());
        }
    }

    List<RegistroAuditoria> falhasDaPetcare() {
        return auditoriaRepository.findByAlvoUsuarioIdOrderByCriadoEmDescIdDesc(petcare.getId()).stream()
                .filter(r -> r.getAcao() == AcaoAuditoria.LOGIN_FALHOU).toList();
    }

    @Test
    void senhaErradaFicaNoRegistroDeAuditoria() throws Exception {
        errarSenha(1);

        List<RegistroAuditoria> falhas = falhasDaPetcare();
        assertThat(falhas).hasSize(1);
        assertThat(falhas.get(0).getMotivo()).contains("1ª tentativa");
        // A senha digitada nunca vai para o registro
        assertThat(falhas.get(0).getMotivo()).doesNotContain("senha-errada");
    }

    @Test
    void cincoSenhasErradasPausamOLoginMesmoComASenhaCerta() throws Exception {
        errarSenha(LoginService.MAX_TENTATIVAS);

        login(EMAIL, SENHA)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.message").value(LoginService.MUITAS_TENTATIVAS))
                .andExpect(jsonPath("$.title").value("Muitas tentativas"));

        assertThat(falhasDaPetcare()).hasSize(LoginService.MAX_TENTATIVAS);
        assertThat(falhasDaPetcare().get(0).getMotivo()).contains("Login pausado");
    }

    @Test
    void tentativaDuranteAPausaNaoGravaOutraLinha() throws Exception {
        errarSenha(LoginService.MAX_TENTATIVAS);

        login(EMAIL, "mais-uma-errada").andExpect(status().isTooManyRequests());
        login(EMAIL, "outra-errada").andExpect(status().isTooManyRequests());

        assertThat(falhasDaPetcare()).hasSize(LoginService.MAX_TENTATIVAS);
    }

    @Test
    void quatroErrosAindaDeixamEntrarComASenhaCerta() throws Exception {
        errarSenha(LoginService.MAX_TENTATIVAS - 1);

        login(EMAIL, SENHA).andExpect(status().isOk());
    }

    @Test
    void tentativasDeMaisDe15MinutosAtrasNaoContam() throws Exception {
        Instant ha16Minutos = Instant.now(relogio).minus(LoginService.JANELA).minusSeconds(60);
        for (int i = 0; i < LoginService.MAX_TENTATIVAS; i++) {
            auditoriaRepository.save(new RegistroAuditoria(petcare, AcaoAuditoria.LOGIN_FALHOU, petcare.getId(),
                    "Tentativa de login", "Senha errada", ha16Minutos));
        }

        login(EMAIL, SENHA).andExpect(status().isOk());
    }

    @Test
    void oLimiteEDeCadaConta() throws Exception {
        errarSenha(LoginService.MAX_TENTATIVAS);

        login("juliana@exemplo.com", SENHA).andExpect(status().isOk());
    }

    @Test
    void emailQueNaoExisteNaoGravaRegistroEContinuaComAMesmaResposta() throws Exception {
        long antes = auditoriaRepository.count();

        for (int i = 0; i <= LoginService.MAX_TENTATIVAS; i++) {
            login("ninguem@exemplo.com", "qualquer-senha")
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.message").value("E-mail ou senha inválidos"));
        }

        assertThat(auditoriaRepository.count()).isEqualTo(antes);
    }
}
