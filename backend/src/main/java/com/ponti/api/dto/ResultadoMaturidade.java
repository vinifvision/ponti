package com.ponti.api.dto;

// Resposta de PUT /startups/{id}/maturidade.
// nivel: o que foi gravado. nivelDasRespostas: o que as respostas dariam sem conferir as provas.
// provaFaltando: o que faltou para subir mais (null quando não faltou nada).
public record ResultadoMaturidade(int nivel, int nivelDasRespostas, String provaFaltando) {
}
