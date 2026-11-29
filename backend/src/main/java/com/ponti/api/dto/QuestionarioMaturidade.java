package com.ponti.api.dto;

import com.ponti.api.model.FaixaFaturamento;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

// Corpo de PUT /startups/{id}/maturidade: as respostas do questionário e as provas dos níveis altos.
// A startup não envia o nível: quem calcula é o servidor (MaturidadeService).
public record QuestionarioMaturidade(
        // Respostas Sim/Não na ordem das perguntas (níveis 2 a 9). O primeiro "Não" encerra.
        @NotNull @Size(max = 8) List<@NotNull Boolean> respostas,
        // Prova do nível 6. Só aceita http:// ou https:// (bloqueia javascript: e afins).
        @Size(max = 500)
        @Pattern(regexp = "(https?://\\S+)?", message = "Link inválido: use um endereço que comece com http:// ou https://")
        String linkPrototipo,
        // Prova do nível 7: onde e com quem a solução foi testada
        @Size(max = 300) String ondeTestou,
        // Prova do nível 8: quantos usuários usam a solução hoje
        @Min(0) Integer usuariosAtivos,
        // Prova do nível 9
        FaixaFaturamento faixaFaturamento) {
}
