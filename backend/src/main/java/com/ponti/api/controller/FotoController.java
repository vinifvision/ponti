package com.ponti.api.controller;

import com.ponti.api.seguranca.Acesso;
import com.ponti.api.service.FotoPerfilService;
import java.net.URI;
import java.time.Duration;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

// Foto de perfil por arquivo: cada um só envia a própria; qualquer pessoa vê (é a foto do perfil público).
@RestController
public class FotoController {

    public record FotoResposta(String fotoUrl) {
    }

    private final FotoPerfilService fotos;
    private final Acesso acesso;

    public FotoController(FotoPerfilService fotos, Acesso acesso) {
        this.fotos = fotos;
        this.acesso = acesso;
    }

    @PostMapping(value = "/mentores/{id}/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public FotoResposta enviarDoMentor(@PathVariable Long id, @RequestParam("arquivo") MultipartFile arquivo) {
        acesso.exigirMentor(id);
        return new FotoResposta(fotos.enviarDoMentor(id, arquivo));
    }

    @PostMapping(value = "/startups/{id}/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public FotoResposta enviarDaStartup(@PathVariable Long id, @RequestParam("arquivo") MultipartFile arquivo) {
        acesso.exigirStartup(id);
        return new FotoResposta(fotos.enviarDaStartup(id, arquivo));
    }

    // Pública (é usada direto no <img>): redireciona para um link temporário do arquivo.
    // O navegador guarda o redirecionamento por 5 minutos, bem menos que a validade do link.
    @GetMapping("/fotos/{tipo}/{id}")
    public ResponseEntity<Void> ver(@PathVariable String tipo, @PathVariable Long id) {
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(fotos.linkDaFoto(tipo, id)))
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePrivate())
                .build();
    }
}
