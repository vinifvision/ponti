package com.ponti.api.service;

import com.ponti.api.arquivos.ArmazenamentoArquivos;
import com.ponti.api.model.Mentor;
import com.ponti.api.model.Startup;
import com.ponti.api.repository.MentorRepository;
import com.ponti.api.repository.StartupRepository;
import java.io.IOException;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

// Foto de perfil enviada como arquivo (startup ou mentor).
// O arquivo vai para o mesmo armazenamento dos anexos (bucket privado no Supabase em produção).
// Como os links do bucket expiram, o fotoUrl aponta para a rota pública GET /fotos/{tipo}/{id},
// que sempre gera um link novo e redireciona para ele. O "?v=" muda a cada envio, para o navegador
// não mostrar a foto antiga guardada no cache.
@Service
public class FotoPerfilService {

    public static final long MAX_BYTES = 2L * 1024 * 1024;

    // extensão -> tipo do conteúdo
    static final Map<String, String> TIPOS = Map.of(
            "png", "image/png",
            "jpg", "image/jpeg",
            "webp", "image/webp");

    private final ArmazenamentoArquivos armazenamento;
    private final MentorRepository mentorRepository;
    private final StartupRepository startupRepository;
    private final Clock relogio;
    private final String urlPublica;

    public FotoPerfilService(ArmazenamentoArquivos armazenamento, MentorRepository mentorRepository,
                             StartupRepository startupRepository, Clock relogio,
                             @Value("${ponti.api.url-publica:http://localhost:8080}") String urlPublica) {
        this.armazenamento = armazenamento;
        this.mentorRepository = mentorRepository;
        this.startupRepository = startupRepository;
        this.relogio = relogio;
        this.urlPublica = urlPublica.replaceAll("/+$", "");
    }

    // ----- enviar -----

    public String enviarDoMentor(Long mentorId, MultipartFile arquivo) {
        Mentor m = mentorRepository.findById(mentorId).orElseThrow(() -> naoEncontrado("Mentor"));
        String antigo = m.getFotoArquivo();
        String caminho = guardar("mentores", mentorId, arquivo);
        m.setFotoArquivo(caminho);
        m.setFotoUrl(urlDaFoto("mentores", mentorId));
        mentorRepository.save(m);
        apagar(antigo);
        return m.getFotoUrl();
    }

    public String enviarDaStartup(Long startupId, MultipartFile arquivo) {
        Startup s = startupRepository.findById(startupId).orElseThrow(() -> naoEncontrado("Startup"));
        String antigo = s.getFotoArquivo();
        String caminho = guardar("startups", startupId, arquivo);
        s.setFotoArquivo(caminho);
        s.setFotoUrl(urlDaFoto("startups", startupId));
        startupRepository.save(s);
        apagar(antigo);
        return s.getFotoUrl();
    }

    // ----- ver (rota pública) -----

    // Link temporário do arquivo da foto, ou 404 se a pessoa não enviou foto
    public String linkDaFoto(String tipo, Long id) {
        String caminho = switch (tipo) {
            case "mentores" -> mentorRepository.findById(id).map(Mentor::getFotoArquivo).orElse(null);
            case "startups" -> startupRepository.findById(id).map(Startup::getFotoArquivo).orElse(null);
            default -> null;
        };
        if (caminho == null) throw naoEncontrado("Foto");
        return armazenamento.linkTemporario(caminho, "foto." + extensaoDoCaminho(caminho));
    }

    // ----- apagar -----

    // Apaga o arquivo da foto (ignora null). Usado ao trocar a foto por um link e ao excluir a conta.
    public void apagar(String caminho) {
        if (caminho != null) armazenamento.apagar(List.of(caminho));
    }

    // ----- apoio -----

    private String guardar(String pasta, Long id, MultipartFile arquivo) {
        if (arquivo == null || arquivo.isEmpty()) throw invalido("Escolha uma imagem.");
        if (arquivo.getSize() > MAX_BYTES) throw invalido("A imagem passa de 2 MB. Escolha uma menor.");
        byte[] bytes;
        try {
            bytes = arquivo.getBytes();
        } catch (IOException e) {
            throw invalido("Não foi possível ler a imagem.");
        }
        // O tipo vem do conteúdo, não do nome: um ".png" que não é imagem é recusado
        String extensao = extensaoDoConteudo(bytes);
        if (extensao == null) throw invalido("Use uma imagem PNG, JPG ou WEBP.");
        String caminho = "fotos/" + pasta + "/" + id + "/" + UUID.randomUUID() + "." + extensao;
        armazenamento.salvar(caminho, bytes, TIPOS.get(extensao));
        return caminho;
    }

    private String urlDaFoto(String pasta, Long id) {
        return urlPublica + "/fotos/" + pasta + "/" + id + "?v=" + relogio.millis();
    }

    // Os primeiros bytes de cada formato são sempre iguais
    static String extensaoDoConteudo(byte[] b) {
        if (comeca(b, 0, 0x89, 0x50, 0x4E, 0x47)) return "png";
        if (comeca(b, 0, 0xFF, 0xD8, 0xFF)) return "jpg";
        if (comeca(b, 0, 0x52, 0x49, 0x46, 0x46) && comeca(b, 8, 0x57, 0x45, 0x42, 0x50)) return "webp"; // RIFF....WEBP
        return null;
    }

    private static boolean comeca(byte[] b, int inicio, int... esperado) {
        if (b.length < inicio + esperado.length) return false;
        for (int i = 0; i < esperado.length; i++) {
            if ((b[inicio + i] & 0xFF) != esperado[i]) return false;
        }
        return true;
    }

    private static String extensaoDoCaminho(String caminho) {
        return caminho.substring(caminho.lastIndexOf('.') + 1);
    }

    private static ResponseStatusException invalido(String mensagem) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, mensagem);
    }

    private static ResponseStatusException naoEncontrado(String oque) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, oque + " não encontrada");
    }
}
