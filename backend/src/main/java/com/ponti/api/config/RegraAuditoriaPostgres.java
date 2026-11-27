package com.ponti.api.config;

import javax.sql.DataSource;
import java.sql.Connection;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

// O Hibernate criou a coluna "acao" do registro de auditoria com uma regra (CHECK) que só aceita as ações
// que existiam quando a tabela nasceu (BLOQUEAR_USUARIO e DESBLOQUEAR_USUARIO). Com ddl-auto=update essa
// regra não é atualizada, então no PostgreSQL de produção as ações novas da LGPD (aceite dos termos,
// download dos dados e exclusão de conta) seriam recusadas. Por isso a regra antiga é removida ao subir a API
// (o enum AcaoAuditoria em Java continua garantindo os valores válidos). Mesmo caso da ContaAdmin.
@Component
@Order(0)
public class RegraAuditoriaPostgres implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(RegraAuditoriaPostgres.class);
    static final String COMANDO = "ALTER TABLE registro_auditoria DROP CONSTRAINT IF EXISTS registro_auditoria_acao_check";

    private final DataSource dataSource;

    public RegraAuditoriaPostgres(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public void run(String... args) {
        if (ehPostgres()) {
            new JdbcTemplate(dataSource).execute(COMANDO);
        }
    }

    boolean ehPostgres() {
        try (Connection conexao = dataSource.getConnection()) {
            return "PostgreSQL".equals(conexao.getMetaData().getDatabaseProductName());
        } catch (Exception e) {
            log.warn("Não foi possível conferir o banco: {}", e.getMessage());
            return false;
        }
    }
}
