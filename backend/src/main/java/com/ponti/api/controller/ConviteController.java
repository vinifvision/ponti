package com.ponti.api.controller;

import com.ponti.api.dto.ConviteDetalhe;
import com.ponti.api.dto.NovoConvite;
import com.ponti.api.model.Convite;
import com.ponti.api.model.StatusConvite;
import com.ponti.api.service.ConviteService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

// Rotas dos convites. As regras (quem pode ver, enviar e responder) ficam no ConviteService.
@RestController
@RequestMapping("/convites")
public class ConviteController {

    private final ConviteService service;

    public ConviteController(ConviteService service) {
        this.service = service;
    }

    // Convites de quem está logado, com filtro opcional de status.
    //   /convites                 -> convites do usuário logado
    //   /convites?status=PENDENTE -> só os pendentes
    @GetMapping
    public List<Convite> listar(@RequestParam(required = false) Long mentorId,
                                @RequestParam(required = false) Long startupId,
                                @RequestParam(required = false) StatusConvite status) {
        return service.listar(mentorId, startupId, status);
    }

    // Mesmos filtros de GET /convites, já com os dados da startup e do mentor.
    // O campo enviadoPor diz de quem foi a iniciativa.
    @GetMapping("/detalhados")
    public List<ConviteDetalhe> listarDetalhados(@RequestParam(required = false) Long mentorId,
                                                 @RequestParam(required = false) Long startupId,
                                                 @RequestParam(required = false) StatusConvite status) {
        return service.listarDetalhados(mentorId, startupId, status);
    }

    @GetMapping("/{id}")
    public Convite buscar(@PathVariable Long id) {
        return service.buscar(id);
    }

    // A startup convida um mentor, ou o mentor convida uma startup (enviadoPor). Sempre nasce PENDENTE.
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Convite criar(@Valid @RequestBody NovoConvite pedido) {
        return service.criar(pedido);
    }

    // Quem recebeu o convite aceita (o lado que não enviou)
    @PostMapping("/{id}/aceitar")
    public Convite aceitar(@PathVariable Long id) {
        return service.aceitar(id);
    }

    // Quem recebeu o convite recusa
    @PostMapping("/{id}/recusar")
    public Convite recusar(@PathVariable Long id) {
        return service.recusar(id);
    }

    // Quem enviou cancela o convite enquanto ele ainda está PENDENTE. O convite é apagado.
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelar(@PathVariable Long id) {
        service.cancelar(id);
    }
}
