package com.ponti.api.model;

// Faixa de faturamento mensal da startup, prova do nível 9 do questionário de maturidade.
// Lista fechada de faixas (nunca um valor exato), para expor o mínimo de dado do negócio.
// O nome do enum (ATE_10_MIL...) é o que trafega na API e fica gravado no banco.
public enum FaixaFaturamento {
    SEM_FATURAMENTO("Ainda não fatura"),
    ATE_10_MIL("Até R$ 10 mil por mês"),
    ACIMA_DE_10_MIL("Acima de R$ 10 mil por mês");

    private final String rotulo;

    FaixaFaturamento(String rotulo) {
        this.rotulo = rotulo;
    }

    public String getRotulo() { return rotulo; }

    // Só conta como prova de operação real quem já fatura alguma coisa
    public boolean fatura() { return this != SEM_FATURAMENTO; }
}
