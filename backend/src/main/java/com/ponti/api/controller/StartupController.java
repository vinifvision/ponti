package com.ponti.api.controller;

import com.ponti.api.dto.AtualizacaoStartup;
import com.ponti.api.dto.ContatoPrivado;
import com.ponti.api.dto.NovaCertificacao;
import com.ponti.api.dto.QuestionarioMaturidade;
import com.ponti.api.dto.ResultadoMaturidade;
import com.ponti.api.dto.StartupRecomendada;
import com.ponti.api.model.Certificacao;
import com.ponti.api.model.Startup;
import com.ponti.api.repository.CertificacaoRepository;
import com.ponti.api.repository.StartupRepository;
import com.ponti.api.seguranca.Acesso;
import com.ponti.api.seguranca.UsuarioLogado;
import com.ponti.api.service.ContaService;
import com.ponti.api.service.ContasBloqueadas;
import com.ponti.api.service.MatchService;
import com.ponti.api.service.FotoPerfilService;
import com.ponti.api.service.MaturidadeService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/startups")
public class StartupController {

    private final StartupRepository repository;
    private final CertificacaoRepository certificacaoRepository;
    private final ContaService contaService;
    private final Acesso acesso;
    private final MatchService matchService;
    private final ContasBloqueadas contasBloqueadas;
    private final MaturidadeService maturidadeService;
    private final FotoPerfilService fotoPerfilService;

    public StartupController(StartupRepository repository, CertificacaoRepository certificacaoRepository,
                             ContaService contaService, Acesso acesso, MatchService matchService,
                             ContasBloqueadas contasBloqueadas, MaturidadeService maturidadeService,
                             FotoPerfilService fotoPerfilService) {
        this.fotoPerfilService = fotoPerfilService;
        this.contasBloqueadas = contasBloqueadas;
        this.maturidadeService = maturidadeService;
        this.repository = repository;
        this.certificacaoRepository = certificacaoRepository;
        this.contaService = contaService;
        this.acesso = acesso;
        this.matchService = matchService;
    }

    // Certificações e conquistas da startup (ex.: programas de aceleração), mais recentes primeiro
    @GetMapping("/{id}/certificacoes")
    public List<Certificacao> listarCertificacoes(@PathVariable Long id) {
        garantirQueExiste(id);
        return certificacaoRepository.findByStartupIdOrderByAnoInicioDescIdDesc(id);
    }

    // Só a própria startup adiciona certificações ao perfil dela
    @PostMapping("/{id}/certificacoes")
    @ResponseStatus(HttpStatus.CREATED)
    public Certificacao adicionarCertificacao(@PathVariable Long id, @Valid @RequestBody NovaCertificacao body) {
        acesso.exigirStartup(id);
        garantirQueExiste(id);
        Certificacao certificacao = body.paraEntidade();
        certificacao.setStartupId(id);
        return certificacaoRepository.save(certificacao);
    }

    // Contato privado da própria startup (tela "Editar perfil"). Ninguém mais acessa.
    @GetMapping("/{id}/contato")
    public ContatoPrivado contato(@PathVariable Long id) {
        acesso.exigirStartup(id);
        Startup s = buscar(id);
        return new ContatoPrivado(s.getWhatsapp(), s.isCompartilharWhatsapp());
    }

    // Só a própria startup remove certificações do perfil dela
    @DeleteMapping("/{id}/certificacoes/{certificacaoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerCertificacao(@PathVariable Long id, @PathVariable Long certificacaoId) {
        acesso.exigirStartup(id);
        Certificacao certificacao = certificacaoRepository.findById(certificacaoId)
                .filter(c -> id.equals(c.getStartupId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Certificação não encontrada"));
        certificacaoRepository.delete(certificacao);
    }

    private void garantirQueExiste(Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Startup não encontrado(a)");
        }
    }

    // Startups ordenadas pela compatibilidade com o mentor logado (temas que ela precisa e setor).
    // Só mentores usam esta lista; a startup logada recebe 403.
    @GetMapping("/recomendadas")
    public List<StartupRecomendada> recomendadas() {
        UsuarioLogado logado = acesso.atual();
        if (logado.mentorId() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, Acesso.SEM_PERMISSAO);
        }
        return matchService.startupsParaMentor(logado.mentorId());
    }

    // READ (todos), sem as startups bloqueadas pelo admin
    @GetMapping
    public List<Startup> listar() {
        var bloqueadas = contasBloqueadas.startups();
        return repository.findAll().stream().filter(s -> !bloqueadas.contains(s.getId())).toList();
    }

    // READ (um)
    @GetMapping("/{id}")
    public Startup buscar(@PathVariable Long id) {
        // Startup bloqueada pelo admin: 404, como nas listas (onde ela some)
        if (contasBloqueadas.startupBloqueada(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Startup não encontrado(a)");
        }
        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Startup não encontrado(a)"));
    }

    // Startups são criadas pelo cadastro (POST /auth/cadastro/startup), que cria também o login.

    // UPDATE: só a própria startup edita o perfil dela
    @PutMapping("/{id}")
    public Startup atualizar(@PathVariable Long id, @Valid @RequestBody Startup body) {
        acesso.exigirStartup(id);
        Startup atual = buscar(id);
        body.setId(id);
        // O WhatsApp e a autorização não vêm no JSON (@JsonIgnore); sem isto o PUT os apagaria
        body.setWhatsapp(atual.getWhatsapp());
        body.setCompartilharWhatsapp(atual.isCompartilharWhatsapp());
        body.setFotoArquivo(atual.getFotoArquivo());
        // Nível e provas são só leitura no JSON (chegam vazios); só mudam pelo questionário
        body.setEstagioMaturidade(atual.getEstagioMaturidade());
        body.setLinkPrototipo(atual.getLinkPrototipo());
        body.setOndeTestou(atual.getOndeTestou());
        body.setUsuariosAtivos(atual.getUsuariosAtivos());
        body.setFaixaFaturamento(atual.getFaixaFaturamento());
        return repository.save(body);
    }

    // Questionário de maturidade: a startup manda as respostas e as provas, e o servidor calcula o nível.
    // Só a própria startup responde o dela. Sem a prova de um nível alto, o nível para no anterior.
    @PutMapping("/{id}/maturidade")
    public ResultadoMaturidade responderMaturidade(@PathVariable Long id,
                                                   @Valid @RequestBody QuestionarioMaturidade questionario) {
        acesso.exigirStartup(id);
        Startup s = buscar(id);
        ResultadoMaturidade resultado = maturidadeService.aplicar(s, questionario);
        repository.save(s);
        return resultado;
    }

    // UPDATE parcial: só os campos enviados mudam (usado pela tela "Meu perfil")
    @PatchMapping("/{id}")
    public Startup atualizarParcial(@PathVariable Long id, @Valid @RequestBody AtualizacaoStartup dados) {
        acesso.exigirStartup(id);
        Startup s = buscar(id);
        if (dados.nome() != null) s.setNome(dados.nome().trim());
        if (dados.descricao() != null) s.setDescricao(texto(dados.descricao()));
        if (dados.videoPitchUrl() != null) s.setVideoPitchUrl(texto(dados.videoPitchUrl()));
        if (dados.fotoUrl() != null) {
            String nova = texto(dados.fotoUrl());
            // Trocou a foto enviada por um link (ou apagou): o arquivo antigo sai do armazenamento
            if (s.getFotoArquivo() != null && !java.util.Objects.equals(nova, s.getFotoUrl())) {
                fotoPerfilService.apagar(s.getFotoArquivo());
                s.setFotoArquivo(null);
            }
            s.setFotoUrl(nova);
        }
        if (dados.atuacoes() != null) s.setAtuacoes(texto(dados.atuacoes()));
        if (dados.segmento() != null) s.setSegmento(texto(dados.segmento()));
        if (dados.cidade() != null) s.setCidade(texto(dados.cidade()));
        if (dados.estado() != null) s.setEstado(texto(dados.estado().toUpperCase()));
        if (dados.site() != null) s.setSite(texto(dados.site()));
        if (dados.necessidades() != null) s.setNecessidades(dados.necessidades());
        if (dados.whatsapp() != null) s.setWhatsapp(texto(dados.whatsapp()));
        if (dados.compartilharWhatsapp() != null) s.setCompartilharWhatsapp(dados.compartilharWhatsapp());
        if (dados.orcamentoSessao() != null) s.setOrcamentoSessao(dados.orcamentoSessao());
        if (Boolean.TRUE.equals(dados.removerOrcamento())) s.setOrcamentoSessao(null);
        return repository.save(s);
    }

    private static String texto(String valor) {
        return valor.isBlank() ? null : valor.trim();
    }

    // DELETE: só a própria startup exclui a conta; leva junto o login e tudo que depende dela
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletar(@PathVariable Long id) {
        acesso.exigirStartup(id);
        contaService.excluirStartup(id);
    }
}
