package com.ponti.api.model;

import java.math.BigDecimal;

// Quanto a startup pretende investir por sessão de mentoria (o "investimento pretendido" do enunciado).
// Lista fechada de faixas: o nome do enum (ATE_100...) é o que trafega na API e fica gravado no banco.
// O teto é o valor máximo da faixa; a última faixa não tem teto (aceita qualquer valor).
public enum OrcamentoSessao {
    ATE_100("Até R$ 100", new BigDecimal("100")),
    DE_100_A_250("De R$ 100 a R$ 250", new BigDecimal("250")),
    ACIMA_DE_250("Acima de R$ 250", null);

    private final String rotulo;
    private final BigDecimal teto;

    OrcamentoSessao(String rotulo, BigDecimal teto) {
        this.rotulo = rotulo;
        this.teto = teto;
    }

    public String getRotulo() { return rotulo; }

    public BigDecimal getTeto() { return teto; }

    // A sessão do mentor cabe nesta faixa? Sessão sem preço (gratuita) sempre cabe.
    public boolean comporta(BigDecimal valorSessao) {
        if (teto == null || valorSessao == null) return true;
        return valorSessao.compareTo(teto) <= 0;
    }
}
