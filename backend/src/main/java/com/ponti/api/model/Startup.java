package com.ponti.api.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
public class Startup {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    private String nome;

    @Column(length = 2000)
    private String descricao;

    private String videoPitchUrl;

    // Logo ou foto da startup
    @Size(max = 500)
    @Column(length = 500)
    private String fotoUrl;
    // Caminho da foto enviada como arquivo (no armazenamento). Nunca sai na API: a foto é vista por fotoUrl.
    @JsonIgnore
    @Column(length = 300)
    private String fotoArquivo;

    @Column(length = 2000)
    private String atuacoes;

    private String segmento;
    private String cidade;
    private String estado;
    private String site;

    // Contato privado e opcional: @JsonIgnore garante que nunca sai nas respostas da API
    // (só é mostrado ao mentor depois do agendamento, se a startup autorizar).
    @JsonIgnore
    @Column(length = 13)
    private String whatsapp;

    // Autorização do dono para mostrar o WhatsApp ao mentor nas mentorias CONFIRMADAS.
    // Começa desligada (null = não autorizou).
    @JsonIgnore
    private Boolean compartilharWhatsapp;

    // Temas em que a startup precisa de ajuda (até 3). É a base do match com os mentores.
    @ElementCollection(fetch = FetchType.EAGER)
    @Enumerated(EnumType.STRING)
    @CollectionTable(name = "startup_necessidades", joinColumns = @JoinColumn(name = "startup_id"))
    @Column(name = "tema")
    private Set<Tema> necessidades = new LinkedHashSet<>();

    // Escala de maturidade (inspirada no TRL): 1 a 9.
    // Só leitura no JSON: quem calcula é o servidor, pelo questionário (PUT /startups/{id}/maturidade).
    // Um estagioMaturidade enviado no PUT ou no PATCH do perfil é ignorado.
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    @Min(1) @Max(9)
    private Integer estagioMaturidade;

    // Provas dos níveis altos do questionário (também só leitura no JSON).
    // Aparecem no perfil para o mentor conferir. Ficam vazias se a startup não alcançou o nível.
    // Nível 6: link do protótipo ou MVP
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    @Size(max = 500)
    @Column(length = 500)
    private String linkPrototipo;

    // Nível 7: onde e com quem a solução foi testada
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    @Size(max = 300)
    @Column(length = 300)
    private String ondeTestou;

    // Nível 8: quantos usuários usam a solução hoje
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private Integer usuariosAtivos;

    // Nível 9: faixa de faturamento mensal (nunca um valor exato)
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private FaixaFaturamento faixaFaturamento;

    // Quanto a startup pretende investir por sessão (opcional). Gravado como texto (ex.: "ATE_100").
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private OrcamentoSessao orcamentoSessao;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }
    public String getVideoPitchUrl() { return videoPitchUrl; }
    public void setVideoPitchUrl(String videoPitchUrl) { this.videoPitchUrl = videoPitchUrl; }
    public String getFotoUrl() { return fotoUrl; }
    public void setFotoUrl(String fotoUrl) { this.fotoUrl = fotoUrl; }
    public String getFotoArquivo() { return fotoArquivo; }
    public void setFotoArquivo(String fotoArquivo) { this.fotoArquivo = fotoArquivo; }
    public String getAtuacoes() { return atuacoes; }
    public void setAtuacoes(String atuacoes) { this.atuacoes = atuacoes; }
    public String getSegmento() { return segmento; }
    public void setSegmento(String segmento) { this.segmento = segmento; }
    public String getCidade() { return cidade; }
    public void setCidade(String cidade) { this.cidade = cidade; }
    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
    public String getSite() { return site; }
    public void setSite(String site) { this.site = site; }
    public String getWhatsapp() { return whatsapp; }
    public void setWhatsapp(String whatsapp) { this.whatsapp = whatsapp; }
    public boolean isCompartilharWhatsapp() { return Boolean.TRUE.equals(compartilharWhatsapp); }
    public void setCompartilharWhatsapp(Boolean compartilharWhatsapp) { this.compartilharWhatsapp = compartilharWhatsapp; }

    // O número que pode ser mostrado à outra parte de uma mentoria confirmada (ou null)
    public String whatsappCompartilhado() { return isCompartilharWhatsapp() ? whatsapp : null; }
    public Set<Tema> getNecessidades() { return necessidades; }
    public void setNecessidades(Set<Tema> necessidades) { this.necessidades = necessidades == null ? new LinkedHashSet<>() : new LinkedHashSet<>(necessidades); }
    public Integer getEstagioMaturidade() { return estagioMaturidade; }
    public void setEstagioMaturidade(Integer estagioMaturidade) { this.estagioMaturidade = estagioMaturidade; }
    public String getLinkPrototipo() { return linkPrototipo; }
    public void setLinkPrototipo(String linkPrototipo) { this.linkPrototipo = linkPrototipo; }
    public String getOndeTestou() { return ondeTestou; }
    public void setOndeTestou(String ondeTestou) { this.ondeTestou = ondeTestou; }
    public Integer getUsuariosAtivos() { return usuariosAtivos; }
    public void setUsuariosAtivos(Integer usuariosAtivos) { this.usuariosAtivos = usuariosAtivos; }
    public FaixaFaturamento getFaixaFaturamento() { return faixaFaturamento; }
    public void setFaixaFaturamento(FaixaFaturamento faixaFaturamento) { this.faixaFaturamento = faixaFaturamento; }
    public OrcamentoSessao getOrcamentoSessao() { return orcamentoSessao; }
    public void setOrcamentoSessao(OrcamentoSessao orcamentoSessao) { this.orcamentoSessao = orcamentoSessao; }
}
