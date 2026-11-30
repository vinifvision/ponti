package com.ponti.api.dto;

import com.ponti.api.model.OrcamentoSessao;
import com.ponti.api.model.Tema;
import com.ponti.api.model.Uf;
import com.ponti.api.model.Whatsapp;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.Set;

// Corpo de PATCH /startups/{id}: só os campos enviados mudam; os que ficam de fora continuam iguais.
// Texto vazio ("") apaga o campo.
// O nível de maturidade não entra aqui: ele só muda pelo questionário (PUT /startups/{id}/maturidade).
public record AtualizacaoStartup(
        @Size(min = 2, max = 120) String nome,
        @Size(max = 2000) String descricao,
        @Size(max = 500) String videoPitchUrl,
        @Size(max = 500) String fotoUrl,
        @Size(max = 2000) String atuacoes,
        @Size(max = 255) String segmento,
        @Size(max = 120) String cidade,
        @Pattern(regexp = "(" + Uf.FORMATO + ")?", message = Uf.MENSAGEM) String estado,
        @Size(max = 500) String site,
        // Lista vazia apaga; ausente mantém
        @Size(max = 3) Set<Tema> necessidades,
        // Opcional para a startup: "" apaga o número
        @Pattern(regexp = "(" + Whatsapp.FORMATO + ")?", message = "WhatsApp inválido: informe DDD + número")
        String whatsapp,
        Boolean compartilharWhatsapp,
        // Quanto pretende investir por sessão; ausente mantém
        OrcamentoSessao orcamentoSessao,
        // true apaga a faixa escolhida (o JSON não diferencia "ausente" de null)
        Boolean removerOrcamento) {

    public AtualizacaoStartup {
        if (whatsapp != null) whatsapp = whatsapp.isBlank() ? "" : Whatsapp.normalizar(whatsapp);
        estado = Uf.normalizar(estado);
    }
}
