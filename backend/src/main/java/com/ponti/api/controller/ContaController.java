package com.ponti.api.controller;

import com.ponti.api.dto.AceiteTermos;
import com.ponti.api.dto.MeusDados;
import com.ponti.api.service.TermosService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import com.ponti.api.seguranca.Acesso;
import com.ponti.api.service.MeusDadosService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Dados da própria conta (LGPD). Cada pessoa só recebe os dados dela: o perfil vem do token, não da URL.
@RestController
@RequestMapping("/conta")
public class ContaController {

    private final MeusDadosService meusDadosService;
    private final TermosService termosService;
    private final Acesso acesso;

    public ContaController(MeusDadosService meusDadosService, TermosService termosService, Acesso acesso) {
        this.meusDadosService = meusDadosService;
        this.termosService = termosService;
        this.acesso = acesso;
    }

    // Aceite pendente: conta criada antes dos termos ou termos que mudaram de versão
    @PostMapping("/aceite-termos")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void aceitarTermos(@Valid @RequestBody AceiteTermos body) {
        termosService.aceitarPendente(acesso.atual(), body.versaoTermos());
    }

    // "Baixar meus dados": devolve um arquivo JSON e o navegador não guarda cópia em cache (no-store)
    @GetMapping("/meus-dados")
    public ResponseEntity<MeusDados> meusDados() {
        MeusDados dados = meusDadosService.gerar(acesso.atual());
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"ponti-meus-dados.json\"")
                .cacheControl(CacheControl.noStore())
                .body(dados);
    }
}
