package com.ponti.api.controller;

import com.ponti.api.dto.PainelPerfil;
import com.ponti.api.model.TipoUsuario;
import com.ponti.api.seguranca.Acesso;
import com.ponti.api.seguranca.UsuarioLogado;
import com.ponti.api.service.PainelService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

// Painel da tela Início de startups e mentores. A rota não recebe id: os números são sempre de quem está
// logado (o id vem do token). O admin não passa daqui (SegurancaConfig), porque ele tem o painel dele.
@RestController
@RequestMapping("/conta")
public class PainelController {

    private final PainelService painelService;
    private final Acesso acesso;

    public PainelController(PainelService painelService, Acesso acesso) {
        this.painelService = painelService;
        this.acesso = acesso;
    }

    @GetMapping("/painel")
    public PainelPerfil meuPainel() {
        UsuarioLogado logado = acesso.atual();
        if (logado.tipo() == TipoUsuario.STARTUP && logado.startupId() != null) {
            return painelService.daStartup(logado.startupId());
        }
        if (logado.tipo() == TipoUsuario.MENTOR && logado.mentorId() != null) {
            return painelService.daMentor(logado.mentorId());
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, Acesso.SEM_PERMISSAO);
    }
}
