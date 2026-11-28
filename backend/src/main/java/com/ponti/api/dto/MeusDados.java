package com.ponti.api.dto;

import com.ponti.api.model.Acompanhamento;
import com.ponti.api.model.AcaoAuditoria;
import com.ponti.api.model.Agendamento;
import com.ponti.api.model.Atividade;
import com.ponti.api.model.Avaliacao;
import com.ponti.api.model.Certificacao;
import com.ponti.api.model.Comentario;
import com.ponti.api.model.Convite;
import com.ponti.api.model.Disponibilidade;
import com.ponti.api.model.Entrega;
import com.ponti.api.model.Meta;
import com.ponti.api.model.TipoUsuario;
import java.time.Instant;
import java.util.List;

// LGPD (direito de acesso, art. 18): tudo que a Ponti guarda sobre a pessoa logada, num arquivo só.
// Fica de fora o que não é dado da pessoa ou é interno: o hash da senha, o e-mail do admin
// e o caminho dos anexos no Storage.
public record MeusDados(
        Instant geradoEm,
        String sobre,
        Conta conta,
        Object perfil,
        Contato contato,
        List<Certificacao> certificacoes,
        List<Disponibilidade> disponibilidade,
        List<Convite> convites,
        List<Agendamento> agendamentos,
        List<Avaliacao> avaliacoes,
        List<AcompanhamentoCompleto> acompanhamentos,
        List<RegistroDaConta> historico) {

    public static final String SOBRE = "Dados que a Ponti guarda sobre você. Dúvidas ou pedidos: ponti.mentorias@gmail.com";

    public record Conta(Long id, String email, TipoUsuario tipo, Instant criadoEm, Instant ultimoAcessoEm,
                        String termosVersao, Instant termosAceitosEm) {
    }

    public record Contato(String whatsapp, boolean compartilharWhatsapp) {
    }

    public record AcompanhamentoCompleto(Acompanhamento acompanhamento, List<Meta> metas,
                                         List<AtividadeCompleta> atividades, List<ArquivoAnexo> anexos) {
    }

    public record AtividadeCompleta(Atividade atividade, List<EntregaCompleta> entregas) {
    }

    public record EntregaCompleta(Entrega entrega, List<Comentario> comentarios) {
    }

    public record ArquivoAnexo(Long id, Long atividadeId, Long entregaId, String nome, long tamanho,
                               String tipoConteudo, Instant criadoEm) {
    }

    // Ações registradas sobre a conta (aceite dos termos, downloads, bloqueios), sem dizer quem do admin fez
    public record RegistroDaConta(AcaoAuditoria acao, String motivo, Instant criadoEm) {
    }
}
