package com.ponti.api.dto;

import com.ponti.api.model.OrcamentoSessao;
import com.ponti.api.model.Tema;
import com.ponti.api.model.Usuario;
import com.ponti.api.model.Uf;
import com.ponti.api.model.Whatsapp;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Set;

// Corpo de POST /auth/cadastro/startup. Só os campos do formulário de cadastro:
// o nível de maturidade é definido depois, em outro formulário.
// A senha tem no máximo 72 caracteres porque o BCrypt ignora o que passa disso.
public record CadastroStartup(
        @NotBlank @Size(max = 255) String nome,
        @NotBlank @Size(max = 255) String areaAtuacao,
        @NotBlank @Size(max = 2000) String sobre,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 8, max = 72) String senha,

        // Opcionais: completam o perfil público da startup
        @Size(max = 255) String cidade,
        @Pattern(regexp = Uf.FORMATO, message = Uf.MENSAGEM) String estado,
        @Size(max = 500) String videoPitchUrl,
        @Size(max = 500) String fotoUrl,
        @Size(max = 500) String site,
        // Opcional para a startup. Se vier, segue o mesmo formato do mentor.
        @Pattern(regexp = Whatsapp.FORMATO, message = "WhatsApp inválido: informe DDD + número")
        String whatsapp,
        // Autoriza mostrar o WhatsApp à outra parte quando a mentoria for confirmada (padrão: não)
        Boolean compartilharWhatsapp,
        // Temas em que a startup precisa de ajuda (até 3); alimentam o match com os mentores
        @Size(max = 3) Set<Tema> necessidades,
        // Quanto pretende investir por sessão (opcional)
        OrcamentoSessao orcamentoSessao,
        // LGPD: aceite obrigatório dos Termos de Uso e da Política de Privacidade, com a versão que a pessoa leu
        @NotNull(message = "é preciso aceitar os Termos de Uso e a Política de Privacidade")
        @AssertTrue(message = "é preciso aceitar os Termos de Uso e a Política de Privacidade")
        Boolean aceitouTermos,
        @NotBlank @Size(max = 20) String versaoTermos) {

    // Normaliza antes da validação, para " Ana@Email.com " ser aceito e não duplicar "ana@email.com"
    public CadastroStartup {
        email = Usuario.normalizarEmail(email);
        whatsapp = Whatsapp.normalizar(whatsapp);
        estado = Uf.normalizar(estado);
        if (estado != null && estado.isEmpty()) estado = null;
    }
}
