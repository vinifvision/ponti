package com.ponti.api.dto;

import com.ponti.api.model.TipoUsuario;
import java.time.LocalDateTime;
import java.util.List;

// Resposta de GET /conta/painel: os números de quem está logado (startup ou mentor), para a tela Início.
// "Outro lado" é o mentor, para a startup, e a startup, para o mentor.
//   interessesEnviados / interessesRecebidos: convites e pedidos de mentoria, em qualquer situação
//   esperandoSuaResposta: o que o outro lado mandou e você ainda não respondeu
//   esperandoOutroLado: o que você mandou e ainda está sem resposta
//   matches: convites aceitos e pedidos confirmados; conexoes: com quantas pessoas diferentes houve match
//   notaMedia e avaliacoes: só do mentor (para a startup, nulo e 0)
//   mentoriasPorMes: mentorias realizadas nos últimos 6 meses, do mais antigo ao atual (mes no formato "2026-12")
public record PainelPerfil(
        TipoUsuario perfil,
        String nome,
        long interessesEnviados,
        long interessesRecebidos,
        long esperandoSuaResposta,
        long esperandoOutroLado,
        long matches,
        long conexoes,
        long mentoriasRealizadas,
        ProximaMentoria proximaMentoria,
        long acompanhamentosAtivos,
        Double notaMedia,
        long avaliacoes,
        List<MesMentorias> mentoriasPorMes) {

    public record ProximaMentoria(Long agendamentoId, LocalDateTime inicio, String comQuem) {
    }

    public record MesMentorias(String mes, long quantidade) {
    }
}
