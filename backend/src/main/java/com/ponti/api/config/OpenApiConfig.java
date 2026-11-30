package com.ponti.api.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import org.springframework.context.annotation.Configuration;

// Dados da documentação gerada pelo springdoc (/swagger-ui.html e /v3/api-docs).
// O @SecurityScheme cria o botão "Authorize" no Swagger para enviar o token JWT.
@Configuration
@OpenAPIDefinition(
        info = @Info(
                title = "Ponti API",
                version = "1.6.0",
                description = "API da Ponti, plataforma que conecta startups em estágio inicial a mentores. "
                        + "Faça login em POST /auth/login e use o token no botão Authorize. "
                        + "A versão comentada da especificação está no openapi.yaml da raiz do repositório."),
        security = @SecurityRequirement(name = "bearerAuth"))
@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class OpenApiConfig {
}
