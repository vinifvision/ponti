package com.ponti.api.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.MutablePropertySources;
import org.springframework.core.env.PropertiesPropertySource;
import org.springframework.core.env.PropertySourcesPropertyResolver;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.support.PropertiesLoaderUtils;

// TESTE DE UNIDADE da configuração do segredo do JWT, sem subir o Spring nem o banco.
// Lemos os arquivos .properties na mesma ordem de prioridade do Spring:
// variáveis de ambiente > application-prod.properties > application.properties.
// Assim provamos que, no perfil prod, o segredo de desenvolvimento nunca é usado.
class JwtSegredoProdTest {

    static final String CHAVE = "ponti.jwt.segredo";

    static PropertySourcesPropertyResolver configuracao(boolean perfilProd, Map<String, Object> ambiente)
            throws IOException {
        MutablePropertySources fontes = new MutablePropertySources();
        fontes.addLast(new MapPropertySource("ambiente", ambiente));
        if (perfilProd) {
            fontes.addLast(new PropertiesPropertySource("prod",
                    PropertiesLoaderUtils.loadProperties(new ClassPathResource("application-prod.properties"))));
        }
        fontes.addLast(new PropertiesPropertySource("padrao",
                PropertiesLoaderUtils.loadProperties(new ClassPathResource("application.properties"))));
        return new PropertySourcesPropertyResolver(fontes);
    }

    @Test
    void producaoSemVariavelNaoSobe() throws IOException {
        PropertySourcesPropertyResolver prod = configuracao(true, Map.of());

        assertThatThrownBy(() -> prod.getRequiredProperty(CHAVE))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("PONTI_JWT_SEGREDO");
    }

    @Test
    void producaoUsaOSegredoDaVariavel() throws IOException {
        String segredo = "segredo-do-render-com-mais-de-32-caracteres";
        PropertySourcesPropertyResolver prod = configuracao(true, Map.of("PONTI_JWT_SEGREDO", segredo));

        assertThat(prod.getRequiredProperty(CHAVE)).isEqualTo(segredo);
    }

    @Test
    void noPcSemVariavelContinuaUsandoOSegredoDeDesenvolvimento() throws IOException {
        PropertySourcesPropertyResolver pc = configuracao(false, Map.of());

        assertThat(pc.getRequiredProperty(CHAVE)).startsWith("segredo-de-desenvolvimento");
    }
}
