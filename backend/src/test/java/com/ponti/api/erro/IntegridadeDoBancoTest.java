package com.ponti.api.erro;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.ponti.api.model.Convite;
import com.ponti.api.model.Mentor;
import com.ponti.api.model.Startup;
import com.ponti.api.model.TipoUsuario;
import com.ponti.api.repository.ConviteRepository;
import com.ponti.api.repository.MentorRepository;
import com.ponti.api.repository.StartupRepository;
import java.net.URI;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.ServletWebRequest;

// Regras que ficam no próprio banco e a resposta 409 quando uma delas é quebrada.
@SpringBootTest
@Transactional
class IntegridadeDoBancoTest {

    @Autowired StartupRepository startupRepository;
    @Autowired MentorRepository mentorRepository;
    @Autowired ConviteRepository conviteRepository;

    Convite convite(Long startupId, Long mentorId, TipoUsuario enviadoPor) {
        Convite c = new Convite();
        c.setStartupId(startupId);
        c.setMentorId(mentorId);
        c.setEnviadoPor(enviadoPor);
        return c;
    }

    @Nested
    class ConviteUnicoPorPar {

        // Simula dois cliques ao mesmo tempo: salva direto pelo repository, sem passar pela checagem do controller
        @Test
        void bancoRecusaSegundoConviteParaOMesmoPar() {
            Startup s = new Startup();
            s.setNome("Startup do Teste");
            Long startupId = startupRepository.save(s).getId();
            Mentor m = new Mentor();
            m.setNome("Mentor do Teste");
            Long mentorId = mentorRepository.save(m).getId();

            conviteRepository.saveAndFlush(convite(startupId, mentorId, TipoUsuario.STARTUP));

            assertThatThrownBy(() -> conviteRepository.saveAndFlush(convite(startupId, mentorId, TipoUsuario.MENTOR)))
                    .isInstanceOf(DataIntegrityViolationException.class);
        }
    }

    @Nested
    class Resposta409 {

        @Test
        void respondeConflitoNoFormatoPadraoSemVazarDetalhesDoBanco() {
            var request = new ServletWebRequest(new MockHttpServletRequest("POST", "/convites"));
            var erro = new DataIntegrityViolationException(
                    "SEGREDO: duplicate key value violates unique constraint uk_convite_startup_mentor");

            ResponseEntity<Object> resposta = new TratadorDeErros().integridade(erro, request);

            assertThat(resposta.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
            ProblemDetail problema = (ProblemDetail) resposta.getBody();
            assertThat(problema.getStatus()).isEqualTo(409);
            assertThat(problema.getTitle()).isEqualTo("Conflito");
            assertThat(problema.getDetail()).startsWith("Não foi possível salvar porque já existe um registro igual");
            assertThat(problema.getProperties()).containsEntry("message", problema.getDetail());
            assertThat(problema.getInstance()).isEqualTo(URI.create("/convites"));
            assertThat(problema.toString()).doesNotContain("SEGREDO").doesNotContain("uk_convite");
        }
    }
}
