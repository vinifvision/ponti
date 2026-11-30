package com.ponti.api.service;

import com.ponti.api.config.RankingPropriedades;
import com.ponti.api.dto.MentorRecomendado;
import com.ponti.api.dto.MentorResposta;
import com.ponti.api.dto.StartupRecomendada;
import com.ponti.api.model.FaseStartup;
import com.ponti.api.model.Mentor;
import com.ponti.api.model.OrcamentoSessao;
import com.ponti.api.model.Startup;
import com.ponti.api.model.Tema;
import com.ponti.api.repository.StartupRepository;
import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

// MATCH entre startups e mentores. Calcula uma compatibilidade de 0 a 100 e explica o motivo.
//
// A regra é simples de propósito, para dar para explicar e conferir na mão. São quatro critérios:
//   - Temas   (60): quantos dos temas que a startup precisa o mentor cobre.
//                  (startup precisa de 3 temas e o mentor cobre 2 -> 2/3 dos 60 pontos)
//   - Setor   (20): o mentor conhece o setor da startup (ex.: PetTech). Se ele atende "todas as áreas",
//                  ganha metade desses pontos.
//   - Estágio (10): a fase da startup (pelo nível de maturidade) está entre as fases que o mentor acompanha.
//   - Valor   (10): o valor da sessão do mentor cabe no orçamento que a startup informou.
// Estágio e valor só contam quando há pelo menos um tema em comum: acompanhar a fase certa ou cobrar
// pouco, sozinho, não faz um mentor "combinar".
// Critério SEM DADO sai da conta: se o mentor não escolheu fases, ou a startup não fez o questionário de
// maturidade ou não informou o orçamento, aquele critério não entra, e a nota é calculada só com os pesos
// que sobram, levada de volta para 0 a 100. Assim ninguém é punido por não ter preenchido um campo.
// Temas + setor juntos valem 80 e formam a "nota-base" (75/25 em 0 a 100, a regra original).
// O resultado vira uma porcentagem e vem com os motivos escritos, para a tela mostrar "por que combina".
@Service
public class MatchService {

    // Pesos da nota-base (temas + setor), em 0 a 100
    static final int PESO_TEMAS = 75;
    static final int PESO_SETOR = 25;
    // Pesos na nota final: a nota-base vale 80 (60 de temas + 20 de setor), estágio 10 e valor 10
    static final int PESO_BASE = 80;
    static final int PESO_ESTAGIO = 10;
    static final int PESO_VALOR = 10;

    private final MentorService mentorService;
    private final StartupRepository startupRepository;
    private final IndicadoresMentorService indicadoresMentorService;
    private final RankingPropriedades parametrosRanking;
    private final Clock relogio;
    private final ContasBloqueadas contasBloqueadas;

    public MatchService(MentorService mentorService, StartupRepository startupRepository,
                        IndicadoresMentorService indicadoresMentorService, RankingPropriedades parametrosRanking,
                        Clock relogio, ContasBloqueadas contasBloqueadas) {
        this.contasBloqueadas = contasBloqueadas;
        this.mentorService = mentorService;
        this.startupRepository = startupRepository;
        this.indicadoresMentorService = indicadoresMentorService;
        this.parametrosRanking = parametrosRanking;
        this.relogio = relogio;
    }

    // Resultado do cálculo: a nota (0 a 100) e os motivos em português
    public record Resultado(int pontos, List<String> motivos) {
    }

    // O que o cálculo precisa de cada lado. Campos podem ser null (= não informado).
    public record DadosStartup(Set<Tema> necessidades, String segmento, Integer estagioMaturidade,
                               OrcamentoSessao orcamento) {
        public static DadosStartup de(Startup s) {
            return new DadosStartup(s.getNecessidades(), s.getSegmento(), s.getEstagioMaturidade(),
                    s.getOrcamentoSessao());
        }
    }

    public record DadosMentor(Set<Tema> temas, String setores, Set<FaseStartup> fases, BigDecimal valorSessao) {
        public static DadosMentor de(Mentor m) {
            return new DadosMentor(m.getTemas(), m.getEcossistemas(), m.getFases(), m.getValorSessao());
        }

        public static DadosMentor de(MentorResposta m) {
            return new DadosMentor(m.temas(), m.ecossistemas(), m.fases(), m.valorSessao());
        }
    }

    // Mentores para a startup logada, na ordem de recomendação (ver RankingMentores): a compatibilidade
    // pesa mais, mas agenda, reputação, responsividade, perfil e atividade também contam.
    // A porcentagem de compatibilidade continua no card, com os motivos do match seguidos dos de ordenação.
    public List<MentorRecomendado> mentoresParaStartup(Long startupId) {
        Startup startup = startupRepository.findById(startupId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Startup não encontrado(a)"));

        Map<Long, MentorResposta> mentores = new HashMap<>();
        Map<Long, Resultado> matches = new HashMap<>();
        for (MentorResposta m : mentorService.listar()) {
            mentores.put(m.id(), m);
            matches.put(m.id(), calcular(DadosStartup.de(startup), DadosMentor.de(m), true));
        }
        Map<Long, Integer> compatibilidades = new HashMap<>();
        matches.forEach((id, r) -> compatibilidades.put(id, r.pontos()));

        IndicadoresMentorService.Coleta coleta = indicadoresMentorService.coletar(startupId, compatibilidades);
        return RankingMentores.ordenar(coleta.indicadores(), coleta.mediaGeral(), startupId, parametrosRanking, relogio)
                .stream()
                .filter(c -> mentores.containsKey(c.indicadores().mentorId()))
                .map(c -> {
                    Long id = c.indicadores().mentorId();
                    Resultado r = matches.get(id);
                    List<String> motivos = new ArrayList<>(r.motivos());
                    motivos.addAll(c.nota().motivos());
                    MentorResposta mentor = mentores.get(id);
                    Boolean cabe = startup.getOrcamentoSessao() == null ? null
                            : startup.getOrcamentoSessao().comporta(mentor.valorSessao());
                    return new MentorRecomendado(mentor, r.pontos(), motivos, cabe);
                })
                .toList();
    }

    // Startups para o mentor logado, da mais compatível para a menos
    public List<StartupRecomendada> startupsParaMentor(Long mentorId) {
        MentorResposta mentor = mentorService.buscar(mentorId);
        var bloqueadas = contasBloqueadas.startups();
        return startupRepository.findAll().stream()
                .filter(s -> !bloqueadas.contains(s.getId()))
                .map(s -> {
                    Resultado r = calcular(DadosStartup.de(s), DadosMentor.de(mentor), false);
                    return new StartupRecomendada(s, r.pontos(), r.motivos());
                })
                .sorted(Comparator.comparingInt(StartupRecomendada::compatibilidade).reversed()
                        .thenComparing(r -> r.startup().getNome()))
                .toList();
    }

    // O cálculo completo, com os quatro critérios. Não depende de banco, então dá para testar direto.
    // paraStartup = true: o texto fala com a startup ("Ajuda com..."); false: fala com o mentor ("Precisa de ajuda com...").
    public static Resultado calcular(DadosStartup startup, DadosMentor mentor, boolean paraStartup) {
        Resultado base = calcular(startup.necessidades(), startup.segmento(), mentor.temas(), mentor.setores(),
                paraStartup);
        List<String> motivos = new ArrayList<>(base.motivos());
        int pesoTotal = PESO_BASE;
        double obtido = base.pontos() * PESO_BASE / 100.0;

        // Estágio e valor só entram quando há pelo menos um tema em comum
        boolean temTemaEmComum = startup.necessidades() != null && mentor.temas() != null
                && startup.necessidades().stream().anyMatch(mentor.temas()::contains);

        // Estágio: só entra se a startup tem nível de maturidade e o mentor escolheu fases
        FaseStartup fase = FaseStartup.doNivel(startup.estagioMaturidade());
        if (temTemaEmComum && fase != null && mentor.fases() != null && !mentor.fases().isEmpty()) {
            pesoTotal += PESO_ESTAGIO;
            if (mentor.fases().contains(fase)) {
                obtido += PESO_ESTAGIO;
                motivos.add(paraStartup
                        ? "Acompanha startups em " + fase.getRotulo()
                        : "Está em " + fase.getRotulo() + ", fase que você acompanha");
            }
        }

        // Valor: só entra se a startup informou o orçamento (sessão sem preço sempre cabe)
        if (startup.orcamento() != null && temTemaEmComum) {
            pesoTotal += PESO_VALOR;
            if (startup.orcamento().comporta(mentor.valorSessao())) {
                obtido += PESO_VALOR;
                motivos.add(paraStartup ? "Cabe no seu orçamento" : "Sua sessão cabe no orçamento dela");
            }
        }

        // Sem critério extra, a nota é exatamente a nota-base (evita diferença de arredondamento)
        int pontos = pesoTotal == PESO_BASE ? base.pontos() : (int) Math.round(obtido * 100 / pesoTotal);
        return new Resultado(Math.min(100, pontos), motivos);
    }

    // Nota-base: só temas e setor (0 a 100). Usada pelo cálculo completo acima.
    static Resultado calcular(Set<Tema> necessidades, String segmento, Set<Tema> temasDoMentor,
                              String setoresDoMentor, boolean paraStartup) {
        Set<Tema> precisa = necessidades == null ? Set.of() : necessidades;
        Set<Tema> ajuda = temasDoMentor == null ? Set.of() : temasDoMentor;
        List<String> motivos = new ArrayList<>();

        // Temas em comum (mantém a ordem em que a startup escolheu)
        Set<Tema> emComum = new LinkedHashSet<>(precisa);
        emComum.retainAll(ajuda);

        double cobertura = precisa.isEmpty() ? 0 : (double) emComum.size() / precisa.size();

        if (precisa.isEmpty()) {
            motivos.add(paraStartup
                    ? "Escolha os temas em que você precisa de ajuda para ver a compatibilidade"
                    : "Esta startup ainda não escolheu os temas em que precisa de ajuda");
        } else if (emComum.isEmpty()) {
            motivos.add(paraStartup
                    ? "Não atua nos temas que você escolheu"
                    : "Você não atua nos temas que esta startup precisa");
        } else {
            String lista = juntar(emComum.stream().map(Tema::getRotulo).toList());
            String contagem = emComum.size() + " de " + precisa.size();
            motivos.add(paraStartup
                    ? "Ajuda com " + lista + " (" + contagem + " temas que você precisa)"
                    : "Precisa de ajuda com " + lista + " (" + contagem + " temas dela, que você domina)");
        }

        double setor = afinidadeDeSetor(segmento, setoresDoMentor);
        if (setor == 1.0) {
            motivos.add(paraStartup ? "Conhece o setor " + segmento.trim() : "Você atua no setor " + segmento.trim());
        } else if (setor > 0) {
            motivos.add(paraStartup ? "Atende todos os setores" : "Você atende todos os setores");
        }

        int pontos = (int) Math.round(PESO_TEMAS * cobertura + PESO_SETOR * setor);
        return new Resultado(Math.min(100, pontos), motivos);
    }

    // 1 = o setor da startup está na lista do mentor; 0,5 = o mentor atende "todas as áreas"; 0 = não
    static double afinidadeDeSetor(String segmento, String setoresDoMentor) {
        if (segmento == null || segmento.isBlank() || setoresDoMentor == null || setoresDoMentor.isBlank()) {
            return 0;
        }
        String alvo = normalizar(segmento);
        Set<String> setores = java.util.Arrays.stream(setoresDoMentor.split("[,;/]"))
                .map(MatchService::normalizar).filter(s -> !s.isEmpty()).collect(Collectors.toSet());
        if (setores.contains(alvo)) return 1.0;
        return setores.stream().anyMatch(s -> s.startsWith("todas")) ? 0.5 : 0;
    }

    // Minúsculas, sem acento e sem "s" no fim, para "Health-tech" combinar com "Health-techs"
    static String normalizar(String texto) {
        String semAcento = Normalizer.normalize(texto.trim().toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return semAcento.endsWith("s") && semAcento.length() > 3
                ? semAcento.substring(0, semAcento.length() - 1) : semAcento;
    }

    private static String juntar(List<String> itens) {
        if (itens.size() == 1) return itens.get(0);
        return String.join(", ", itens.subList(0, itens.size() - 1)) + " e " + itens.get(itens.size() - 1);
    }
}
