package com.ponti.api.service;

import com.ponti.api.dto.ConviteDetalhe;
import com.ponti.api.dto.NovoConvite;
import com.ponti.api.model.Convite;
import com.ponti.api.model.Mentor;
import com.ponti.api.model.Startup;
import com.ponti.api.model.StatusConvite;
import com.ponti.api.model.TipoUsuario;
import com.ponti.api.repository.ConviteRepository;
import com.ponti.api.repository.MentorRepository;
import com.ponti.api.repository.StartupRepository;
import com.ponti.api.seguranca.Acesso;
import com.ponti.api.seguranca.UsuarioLogado;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

// Regras dos convites entre startups e mentores. Resumo das permissões:
//  - cada um só vê os próprios convites (a startup, os dela; o mentor, os dele);
//  - quem envia precisa ser o lado que aparece como remetente (enviadoPor);
//  - quem responde (aceita ou recusa) é sempre o outro lado, e só enquanto o convite estiver PENDENTE;
//  - quem enviou pode cancelar, também só enquanto estiver PENDENTE (o convite é apagado);
//  - só existe um convite por par startup + mentor, seja qual for o sentido.
@Service
public class ConviteService {

    private final ConviteRepository repository;
    private final StartupRepository startupRepository;
    private final MentorRepository mentorRepository;
    private final Acesso acesso;

    public ConviteService(ConviteRepository repository,
                          StartupRepository startupRepository,
                          MentorRepository mentorRepository,
                          Acesso acesso) {
        this.repository = repository;
        this.startupRepository = startupRepository;
        this.mentorRepository = mentorRepository;
        this.acesso = acesso;
    }

    // ----- consultas -----

    // Convites de quem está logado, com filtro opcional de status.
    // startupId/mentorId continuam aceitos, mas só para o próprio perfil.
    @Transactional(readOnly = true)
    public List<Convite> listar(Long mentorId, Long startupId, StatusConvite status) {
        UsuarioLogado logado = acesso.atual();
        if (mentorId != null || (startupId == null && logado.mentorId() != null)) {
            Long id = mentorId != null ? mentorId : logado.mentorId();
            acesso.exigirMentor(id);
            return status != null ? repository.findByMentorIdAndStatus(id, status) : repository.findByMentorId(id);
        }
        Long id = startupId != null ? startupId : logado.startupId();
        acesso.exigirStartup(id);
        return status != null ? repository.findByStartupIdAndStatus(id, status) : repository.findByStartupId(id);
    }

    // Mesmos filtros de listar, já com os dados da startup e do mentor
    @Transactional(readOnly = true)
    public List<ConviteDetalhe> listarDetalhados(Long mentorId, Long startupId, StatusConvite status) {
        return listar(mentorId, startupId, status).stream().map(this::detalhar).toList();
    }

    // Um convite: só a startup e o mentor dele podem ver
    @Transactional(readOnly = true)
    public Convite buscar(Long id) {
        Convite convite = procurar(id);
        acesso.exigirParticipante(convite.getStartupId(), convite.getMentorId());
        return convite;
    }

    // ----- ações -----

    // Sempre nasce PENDENTE. A @UniqueConstraint do Convite segura o caso de dois pedidos ao mesmo tempo
    // (vira 409 no TratadorDeErros); a checagem abaixo dá uma mensagem mais clara no caso comum.
    @Transactional
    public Convite criar(NovoConvite pedido) {
        TipoUsuario enviadoPor = pedido.enviadoPor() != null ? pedido.enviadoPor() : TipoUsuario.STARTUP;
        if (enviadoPor == TipoUsuario.MENTOR) {
            acesso.exigirMentor(pedido.mentorId());
        } else {
            acesso.exigirStartup(pedido.startupId());
        }
        if (!startupRepository.existsById(pedido.startupId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Startup não encontrada");
        }
        if (!mentorRepository.existsById(pedido.mentorId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Mentor não encontrado");
        }
        if (repository.existsByStartupIdAndMentorId(pedido.startupId(), pedido.mentorId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Já existe um convite entre essa startup e esse mentor");
        }
        Convite convite = new Convite();
        convite.setStartupId(pedido.startupId());
        convite.setMentorId(pedido.mentorId());
        convite.setEnviadoPor(enviadoPor);
        convite.setStatus(StatusConvite.PENDENTE);
        convite.setCriadoEm(Instant.now());
        return repository.save(convite);
    }

    @Transactional
    public Convite aceitar(Long id) {
        return responder(id, StatusConvite.ACEITO);
    }

    @Transactional
    public Convite recusar(Long id) {
        return responder(id, StatusConvite.RECUSADO);
    }

    // Quem enviou desiste do convite antes da resposta. O convite é apagado (não vira um status novo):
    // assim o par startup + mentor fica livre para um novo convite, e não guardamos um dado sem uso (LGPD).
    @Transactional
    public void cancelar(Long id) {
        Convite convite = procurar(id);
        if (convite.getEnviadoPor() == TipoUsuario.MENTOR) {
            acesso.exigirMentor(convite.getMentorId());
        } else {
            acesso.exigirStartup(convite.getStartupId());
        }
        if (convite.getStatus() != StatusConvite.PENDENTE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Só dá para cancelar um convite que ainda não foi respondido");
        }
        repository.delete(convite);
        repository.flush();
    }

    // ----- apoio -----

    private Convite responder(Long id, StatusConvite novoStatus) {
        Convite convite = procurar(id);
        if (convite.getEnviadoPor() == TipoUsuario.MENTOR) {
            acesso.exigirStartup(convite.getStartupId());
        } else {
            acesso.exigirMentor(convite.getMentorId());
        }
        if (convite.getStatus() != StatusConvite.PENDENTE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Esse convite já foi respondido (" + convite.getStatus() + ")");
        }
        convite.setStatus(novoStatus);
        convite.setRespondidoEm(Instant.now());
        return repository.save(convite);
    }

    // O site da startup só aparece depois que o convite é aceito
    private ConviteDetalhe detalhar(Convite convite) {
        Startup s = startupRepository.findById(convite.getStartupId()).orElse(null);
        Mentor m = mentorRepository.findById(convite.getMentorId()).orElse(null);
        boolean aceito = convite.getStatus() == StatusConvite.ACEITO;

        ConviteDetalhe.StartupResumo startup = s == null ? null : new ConviteDetalhe.StartupResumo(
                s.getId(), s.getNome(), s.getDescricao(), s.getSegmento(), s.getCidade(), s.getEstado(),
                s.getEstagioMaturidade(), s.getVideoPitchUrl(), s.getFotoUrl(), aceito ? s.getSite() : null);
        ConviteDetalhe.MentorResumo mentor = m == null ? null : new ConviteDetalhe.MentorResumo(
                m.getId(), m.getNome(), m.getAreasAtuacao(), m.getEcossistemas(), m.getValorSessao(),
                m.getDuracaoSessaoMinutos(), m.getFotoUrl(), m.getLinkedinUrl());

        return new ConviteDetalhe(convite.getId(), convite.getStatus(), convite.getEnviadoPor(), startup, mentor);
    }

    private Convite procurar(Long id) {
        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Convite não encontrado(a)"));
    }
}
