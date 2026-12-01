package com.ponti.api.service;

import com.ponti.api.dto.PainelPerfil;
import com.ponti.api.dto.PainelPerfil.MesMentorias;
import com.ponti.api.dto.PainelPerfil.ProximaMentoria;
import com.ponti.api.model.Acompanhamento;
import com.ponti.api.model.Agendamento;
import com.ponti.api.model.Avaliacao;
import com.ponti.api.model.Convite;
import com.ponti.api.model.Mentor;
import com.ponti.api.model.StatusAcompanhamento;
import com.ponti.api.model.StatusAgendamento;
import com.ponti.api.model.StatusConvite;
import com.ponti.api.model.Startup;
import com.ponti.api.model.TipoUsuario;
import com.ponti.api.repository.AcompanhamentoRepository;
import com.ponti.api.repository.AgendamentoRepository;
import com.ponti.api.repository.AvaliacaoRepository;
import com.ponti.api.repository.ConviteRepository;
import com.ponti.api.repository.MentorRepository;
import com.ponti.api.repository.StartupRepository;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

// Números da tela Início de cada perfil. Só recebe o id de quem está logado (vem do token, no controller),
// então ninguém consegue ver os números de outra pessoa.
// As regras são as mesmas do dashboard do admin: match = convite aceito ou pedido confirmado;
// mentoria realizada = pedido confirmado cujo horário já terminou.
@Service
public class PainelService {

    static final int MESES_NO_GRAFICO = 6;

    private final StartupRepository startupRepository;
    private final MentorRepository mentorRepository;
    private final ConviteRepository conviteRepository;
    private final AgendamentoRepository agendamentoRepository;
    private final AcompanhamentoRepository acompanhamentoRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final Clock relogio;

    public PainelService(StartupRepository startupRepository, MentorRepository mentorRepository,
                         ConviteRepository conviteRepository, AgendamentoRepository agendamentoRepository,
                         AcompanhamentoRepository acompanhamentoRepository, AvaliacaoRepository avaliacaoRepository,
                         Clock relogio) {
        this.startupRepository = startupRepository;
        this.mentorRepository = mentorRepository;
        this.conviteRepository = conviteRepository;
        this.agendamentoRepository = agendamentoRepository;
        this.acompanhamentoRepository = acompanhamentoRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.relogio = relogio;
    }

    @Transactional(readOnly = true)
    public PainelPerfil daStartup(Long startupId) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Perfil não encontrado"));
        return montar(TipoUsuario.STARTUP, startup.getNome(),
                conviteRepository.findByStartupId(startupId),
                agendamentoRepository.findByStartupIdOrderByInicioAsc(startupId),
                acompanhamentoRepository.findByStartupId(startupId),
                List.of());
    }

    @Transactional(readOnly = true)
    public PainelPerfil daMentor(Long mentorId) {
        Mentor mentor = mentorRepository.findById(mentorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Perfil não encontrado"));
        return montar(TipoUsuario.MENTOR, mentor.getNome(),
                conviteRepository.findByMentorId(mentorId),
                agendamentoRepository.findByMentorIdOrderByInicioAsc(mentorId),
                acompanhamentoRepository.findByMentorId(mentorId),
                avaliacaoRepository.findByMentorIdOrderByCriadoEmDesc(mentorId));
    }

    private PainelPerfil montar(TipoUsuario perfil, String nome, List<Convite> convites, List<Agendamento> pedidos,
                                List<Acompanhamento> acompanhamentos, List<Avaliacao> avaliacoes) {
        LocalDateTime agora = LocalDateTime.now(relogio);
        boolean souStartup = perfil == TipoUsuario.STARTUP;

        // Interesses. Pedido de mentoria sempre parte da startup; convite pode partir de qualquer um dos dois.
        long convitesEnviados = convites.stream().filter(c -> remetente(c) == perfil).count();
        long convitesRecebidos = convites.size() - convitesEnviados;
        long interessesEnviados = convitesEnviados + (souStartup ? pedidos.size() : 0);
        long interessesRecebidos = convitesRecebidos + (souStartup ? 0 : pedidos.size());

        // O que está sem resposta, e de quem é a vez de responder
        long pedidosPendentes = pedidos.stream().filter(a -> a.getStatus() == StatusAgendamento.PENDENTE).count();
        long convitesPendentesEnviados = convites.stream()
                .filter(c -> c.getStatus() == StatusConvite.PENDENTE && remetente(c) == perfil).count();
        long convitesPendentesRecebidos = convites.stream()
                .filter(c -> c.getStatus() == StatusConvite.PENDENTE && remetente(c) != perfil).count();
        long esperandoSuaResposta = convitesPendentesRecebidos + (souStartup ? 0 : pedidosPendentes);
        long esperandoOutroLado = convitesPendentesEnviados + (souStartup ? pedidosPendentes : 0);

        // Matches e com quantas pessoas diferentes
        long matches = 0;
        Set<Long> conectados = new HashSet<>();
        for (Convite c : convites) {
            if (c.getStatus() != StatusConvite.ACEITO) continue;
            matches++;
            conectados.add(souStartup ? c.getMentorId() : c.getStartupId());
        }
        for (Agendamento a : pedidos) {
            if (a.getStatus() != StatusAgendamento.CONFIRMADO) continue;
            matches++;
            conectados.add(souStartup ? a.getMentorId() : a.getStartupId());
        }

        List<Agendamento> realizadas = pedidos.stream().filter(a -> realizada(a, agora)).toList();

        ProximaMentoria proxima = pedidos.stream()
                .filter(a -> a.getStatus() == StatusAgendamento.CONFIRMADO && a.getInicio() != null
                        && a.getInicio().isAfter(agora))
                .min(Comparator.comparing(Agendamento::getInicio))
                .map(a -> new ProximaMentoria(a.getId(), a.getInicio(),
                        souStartup ? nomeMentor(a.getMentorId()) : nomeStartup(a.getStartupId())))
                .orElse(null);

        long acompanhamentosAtivos = acompanhamentos.stream()
                .filter(a -> a.getStatus() == StatusAcompanhamento.ATIVO).count();

        Double notaMedia = avaliacoes.isEmpty() ? null
                : Math.round(avaliacoes.stream().mapToInt(Avaliacao::getNota).average().orElse(0) * 10) / 10.0;

        return new PainelPerfil(perfil, nome, interessesEnviados, interessesRecebidos, esperandoSuaResposta,
                esperandoOutroLado, matches, conectados.size(), realizadas.size(), proxima, acompanhamentosAtivos,
                notaMedia, avaliacoes.size(), porMes(realizadas, YearMonth.from(agora)));
    }

    // Sempre 6 meses (o atual e os 5 anteriores), mesmo os que ficaram com zero, para o gráfico não ter buracos
    private static List<MesMentorias> porMes(List<Agendamento> realizadas, YearMonth atual) {
        List<MesMentorias> meses = new ArrayList<>();
        for (int i = MESES_NO_GRAFICO - 1; i >= 0; i--) {
            YearMonth mes = atual.minusMonths(i);
            long quantidade = realizadas.stream().filter(a -> YearMonth.from(a.getFim()).equals(mes)).count();
            meses.add(new MesMentorias(mes.toString(), quantidade));
        }
        return meses;
    }

    private static boolean realizada(Agendamento a, LocalDateTime agora) {
        return a.getStatus() == StatusAgendamento.CONFIRMADO && a.getFim() != null && a.getFim().isBefore(agora);
    }

    // Convites antigos podem não ter o remetente gravado: o padrão do sistema é a startup
    private static TipoUsuario remetente(Convite c) {
        return c.getEnviadoPor() == null ? TipoUsuario.STARTUP : c.getEnviadoPor();
    }

    private String nomeMentor(Long id) {
        return mentorRepository.findById(id).map(Mentor::getNome).orElse("Mentor excluído");
    }

    private String nomeStartup(Long id) {
        return startupRepository.findById(id).map(Startup::getNome).orElse("Startup excluída");
    }
}
