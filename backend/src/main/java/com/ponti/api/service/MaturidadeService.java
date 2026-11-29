package com.ponti.api.service;

import com.ponti.api.dto.QuestionarioMaturidade;
import com.ponti.api.dto.ResultadoMaturidade;
import com.ponti.api.model.Startup;
import java.util.List;
import org.springframework.stereotype.Service;

// Calcula o nível de maturidade da startup (escala inspirada no TRL, 1 a 9).
// Mesma regra do front (shared/maturidade.ts): o nível é o da última resposta "Sim" consecutiva.
// Diferença: dos níveis 6 a 9 em diante, cada nível só vale se a prova dele foi enviada.
// Sem a prova, o nível para no anterior (os níveis 2 a 5 não pedem prova, então o mínimo é 5).
@Service
public class MaturidadeService {

    public static final int NIVEL_INICIAL = 1;
    public static final int NIVEL_MAXIMO = 9;
    // A primeira pergunta leva ao nível 2; a última, ao 9
    private static final int NIVEL_DA_PRIMEIRA_PERGUNTA = 2;

    public static final int NIVEL_PROTOTIPO = 6;
    public static final int NIVEL_AMBIENTE_REAL = 7;
    public static final int NIVEL_QUALIFICADA = 8;
    public static final int NIVEL_OPERACAO = 9;

    // Nível que as respostas dariam, sem conferir prova nenhuma
    public int nivelDasRespostas(List<Boolean> respostas) {
        int nivel = NIVEL_INICIAL;
        if (respostas == null) return nivel;
        for (int i = 0; i < respostas.size() && nivel < NIVEL_MAXIMO; i++) {
            if (!Boolean.TRUE.equals(respostas.get(i))) break;
            nivel = NIVEL_DA_PRIMEIRA_PERGUNTA + i;
        }
        return nivel;
    }

    // Calcula o nível com as provas e grava na startup (nível e provas). Quem salva no banco é o controller.
    public ResultadoMaturidade aplicar(Startup startup, QuestionarioMaturidade q) {
        int nivelDasRespostas = nivelDasRespostas(q.respostas());
        int nivel = NIVEL_INICIAL;
        String provaFaltando = null;
        for (int n = NIVEL_DA_PRIMEIRA_PERGUNTA; n <= nivelDasRespostas; n++) {
            provaFaltando = provaQueFalta(n, q);
            if (provaFaltando != null) break;
            nivel = n;
        }

        startup.setEstagioMaturidade(nivel);
        // Só guarda a prova dos níveis alcançados; o resto é apagado para não ficar prova velha no perfil
        startup.setLinkPrototipo(nivel >= NIVEL_PROTOTIPO ? q.linkPrototipo().trim() : null);
        startup.setOndeTestou(nivel >= NIVEL_AMBIENTE_REAL ? q.ondeTestou().trim() : null);
        startup.setUsuariosAtivos(nivel >= NIVEL_QUALIFICADA ? q.usuariosAtivos() : null);
        startup.setFaixaFaturamento(nivel >= NIVEL_OPERACAO ? q.faixaFaturamento() : null);

        return new ResultadoMaturidade(nivel, nivelDasRespostas, provaFaltando);
    }

    // O que falta para o nível valer (null = não falta nada)
    private static String provaQueFalta(int nivel, QuestionarioMaturidade q) {
        return switch (nivel) {
            case NIVEL_PROTOTIPO -> vazio(q.linkPrototipo()) ? "o link do protótipo ou MVP" : null;
            case NIVEL_AMBIENTE_REAL -> vazio(q.ondeTestou()) ? "onde e com quem a solução foi testada" : null;
            case NIVEL_QUALIFICADA -> q.usuariosAtivos() == null || q.usuariosAtivos() < 1
                    ? "quantos usuários usam a solução hoje" : null;
            case NIVEL_OPERACAO -> q.faixaFaturamento() == null || !q.faixaFaturamento().fatura()
                    ? "a faixa de faturamento" : null;
            default -> null;
        };
    }

    private static boolean vazio(String texto) {
        return texto == null || texto.isBlank();
    }
}
