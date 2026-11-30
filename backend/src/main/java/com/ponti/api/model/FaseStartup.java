package com.ponti.api.model;

// Fases de uma startup, agrupando os níveis do questionário de maturidade (1 a 9).
// O mentor escolhe em quais fases gosta de atuar; o match compara com a fase da startup.
// O nome do enum (IDEACAO...) é o que trafega na API e fica gravado no banco; o rótulo vai para a tela.
public enum FaseStartup {
    IDEACAO("Ideação", 1, 3),
    VALIDACAO("Validação", 4, 6),
    OPERACAO("Operação", 7, 9);

    private final String rotulo;
    private final int nivelMinimo;
    private final int nivelMaximo;

    FaseStartup(String rotulo, int nivelMinimo, int nivelMaximo) {
        this.rotulo = rotulo;
        this.nivelMinimo = nivelMinimo;
        this.nivelMaximo = nivelMaximo;
    }

    public String getRotulo() { return rotulo; }

    public int getNivelMinimo() { return nivelMinimo; }

    public int getNivelMaximo() { return nivelMaximo; }

    // A fase de um nível de maturidade (null quando a startup ainda não fez o questionário)
    public static FaseStartup doNivel(Integer nivel) {
        if (nivel == null) return null;
        for (FaseStartup fase : values()) {
            if (nivel >= fase.nivelMinimo && nivel <= fase.nivelMaximo) return fase;
        }
        return nivel < IDEACAO.nivelMinimo ? IDEACAO : OPERACAO;
    }
}
