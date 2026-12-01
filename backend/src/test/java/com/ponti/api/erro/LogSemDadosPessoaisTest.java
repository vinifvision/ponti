package com.ponti.api.erro;

import static org.assertj.core.api.Assertions.assertThat;

import java.sql.SQLException;
import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

// TESTE DE UNIDADE: quando o banco recusa um dado repetido, o log não pode levar o dado da pessoa (LGPD)
class LogSemDadosPessoaisTest {

    static final String MENSAGEM_DO_BANCO = "Key (email)=(ana@gmail.com) already exists.";

    @Test
    void comNomeDaRegraOLogMostraSoARegra() {
        var erro = new DataIntegrityViolationException("erro", new ConstraintViolationException(
                MENSAGEM_DO_BANCO, new SQLException(MENSAGEM_DO_BANCO), "uk_usuario_email"));

        String resumo = TratadorDeErros.resumoSemDados(erro);

        assertThat(resumo).isEqualTo("regra uk_usuario_email");
        assertThat(resumo).doesNotContain("ana@gmail.com");
    }

    @Test
    void semNomeDaRegraOLogMostraSoOTipoDoErro() {
        var erro = new DataIntegrityViolationException("erro", new SQLException(MENSAGEM_DO_BANCO));

        String resumo = TratadorDeErros.resumoSemDados(erro);

        assertThat(resumo).isEqualTo("SQLException");
        assertThat(resumo).doesNotContain("ana@gmail.com");
    }
}
