package com.ponti.api.dto;

import java.util.List;

// Um mentor na lista da startup, com a compatibilidade (0 a 100) e os motivos escritos.
// cabeNoOrcamento: o valor da sessão do mentor cabe na faixa que a startup escolheu
// (null quando a startup não informou o orçamento). Não mexe na compatibilidade: é só para o selo e o filtro.
public record MentorRecomendado(MentorResposta mentor, int compatibilidade, List<String> motivos,
                                Boolean cabeNoOrcamento) {
}
