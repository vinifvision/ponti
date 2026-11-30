package com.ponti.api.model;

// Sigla de estado (UF) do Brasil, usada na localização da startup e do mentor.
// FORMATO aceita só as 27 siglas. normalizar() tira espaços e põe em maiúsculas antes da validação,
// para " pe " virar "PE". Texto vazio continua vazio (no PATCH, "" apaga o campo).
public final class Uf {

    public static final String FORMATO =
            "AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO";

    public static final String MENSAGEM = "UF inválida: use a sigla do estado, ex.: PE";

    private Uf() {
    }

    public static String normalizar(String uf) {
        return uf == null ? null : uf.trim().toUpperCase();
    }
}
