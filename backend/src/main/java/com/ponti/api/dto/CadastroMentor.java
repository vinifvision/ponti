package com.ponti.api.dto;

import com.ponti.api.model.FaseStartup;
import com.ponti.api.model.Tema;
import com.ponti.api.model.Usuario;
import com.ponti.api.model.Uf;
import com.ponti.api.model.Whatsapp;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import java.util.Set;

// Corpo de POST /auth/cadastro/mentor. Só os campos do formulário de cadastro.
// A senha tem no máximo 72 caracteres porque o BCrypt ignora o que passa disso.
public record CadastroMentor(
        // Etapa 1: conta
        @NotBlank @Size(max = 255) String nome,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 8, max = 72) String senha,
        // Obrigatório para o mentor. Aceita "(81) 99999-8888"; é gravado como "5581999998888".
        @NotBlank @Pattern(regexp = Whatsapp.FORMATO, message = "WhatsApp inválido: informe DDD + número")
        String whatsapp,
        // Autoriza mostrar o WhatsApp à outra parte quando a mentoria for confirmada (padrão: não)
        Boolean compartilharWhatsapp,

        // Etapa 2: perfil profissional
        @NotBlank @Size(max = 255) String areaAtuacao,
        @Size(max = 255) String ecossistemas,
        // Temas em que o mentor ajuda (até 5); alimentam o match com as startups
        @Size(max = 5) Set<Tema> temas,
        // Fases de startup que gosta de acompanhar (opcional); também entram no match
        Set<FaseStartup> fases,
        @NotNull @Min(0) @Max(70) Integer anosExperiencia,
        @NotBlank @Size(max = 2000) String sobre,
        @Size(max = 500) String fotoUrl,
        @Size(max = 500) String videoUrl,
        @Size(max = 500) String linkedinUrl,
        // Localização e cargo atual (opcionais)
        @Size(max = 120) String cidade,
        @Pattern(regexp = Uf.FORMATO, message = Uf.MENSAGEM) String estado,
        @Size(max = 120) String cargoAtual,
        @Valid @Size(max = 20) List<NovaCertificacao> certificacoes,

        // Etapa 3: como é a mentoria. Valor 0 = mentoria gratuita.
        @NotNull @DecimalMin("0") @DecimalMax("100000") @Digits(integer = 6, fraction = 2) BigDecimal valorSessao,
        @NotNull @Min(15) @Max(240) Integer duracaoSessaoMinutos,
        // LGPD: aceite obrigatório dos Termos de Uso e da Política de Privacidade, com a versão que a pessoa leu
        @NotNull(message = "é preciso aceitar os Termos de Uso e a Política de Privacidade")
        @AssertTrue(message = "é preciso aceitar os Termos de Uso e a Política de Privacidade")
        Boolean aceitouTermos,
        @NotBlank @Size(max = 20) String versaoTermos) {

    // Normaliza antes da validação, para " Ana@Email.com " ser aceito e não duplicar "ana@email.com"
    public CadastroMentor {
        email = Usuario.normalizarEmail(email);
        whatsapp = Whatsapp.normalizar(whatsapp);
        estado = Uf.normalizar(estado);
        if (estado != null && estado.isEmpty()) estado = null;
    }
}
