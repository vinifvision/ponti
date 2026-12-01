package com.ponti.api.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
public class Mentor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    private String nome;

    @Column(length = 2000)
    private String bio;

    private String areasAtuacao;
    private String ecossistemas;

    // Temas em que o mentor ajuda (até 5). É a base do match com as startups.
    @ElementCollection(fetch = FetchType.EAGER)
    @Enumerated(EnumType.STRING)
    @CollectionTable(name = "mentor_temas", joinColumns = @JoinColumn(name = "mentor_id"))
    @Column(name = "tema")
    private Set<Tema> temas = new LinkedHashSet<>();

    // Fases de startup que o mentor gosta de acompanhar (Ideação, Validação, Operação).
    // Entra no match comparando com a fase da startup. Vazio = não informou (o critério fica de fora).
    @ElementCollection(fetch = FetchType.EAGER)
    @Enumerated(EnumType.STRING)
    @CollectionTable(name = "mentor_fases", joinColumns = @JoinColumn(name = "mentor_id"))
    @Column(name = "fase", length = 20)
    private Set<FaseStartup> fases = new LinkedHashSet<>();

    // Tempo de experiência, em anos
    @Min(0) @Max(70)
    private Integer anosExperiencia;

    // Valor por sessão, definido pelo próprio mentor (0 = mentoria gratuita)
    private BigDecimal valorSessao;

    // Duração de cada sessão de mentoria, em minutos
    @Min(15) @Max(240)
    private Integer duracaoSessaoMinutos;

    // Endereço da foto de perfil
    @Size(max = 500)
    @Column(length = 500)
    private String fotoUrl;
    // Caminho da foto enviada como arquivo (no armazenamento). Nunca sai na API: a foto é vista por fotoUrl.
    @JsonIgnore
    @Column(length = 300)
    private String fotoArquivo;

    // Vídeo de apresentação (ex.: YouTube)
    @Size(max = 500)
    @Column(length = 500)
    private String videoUrl;

    @Size(max = 500)
    @Column(length = 500)
    private String linkedinUrl;
    // Localização (opcional): cidade e sigla do estado
    @Size(max = 120)
    @Column(length = 120)
    private String cidade;
    @Size(max = 2)
    @Column(length = 2)
    private String estado;
    // Cargo atual (opcional), ex.: "Head de Produto na X"
    @Size(max = 120)
    @Column(length = 120)
    private String cargoAtual;

    // Contato privado: @JsonIgnore garante que nunca sai nas respostas da API
    // (só é mostrado à startup depois do agendamento, se o mentor autorizar).
    @JsonIgnore
    @Column(length = 13)
    private String whatsapp;

    // Autorização do dono para mostrar o WhatsApp à startup nas mentorias CONFIRMADAS.
    // Começa desligada (null = não autorizou).
    @JsonIgnore
    private Boolean compartilharWhatsapp;

    // Data do cadastro (base do bônus de mentor novo no ranking). Nulo nos registros antigos.
    private Instant criadoEm;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
    public String getAreasAtuacao() { return areasAtuacao; }
    public void setAreasAtuacao(String areasAtuacao) { this.areasAtuacao = areasAtuacao; }
    public Set<Tema> getTemas() { return temas; }
    public void setTemas(Set<Tema> temas) { this.temas = temas == null ? new LinkedHashSet<>() : new LinkedHashSet<>(temas); }
    public Set<FaseStartup> getFases() { return fases; }
    public void setFases(Set<FaseStartup> fases) { this.fases = fases == null ? new LinkedHashSet<>() : new LinkedHashSet<>(fases); }
    public String getEcossistemas() { return ecossistemas; }
    public void setEcossistemas(String ecossistemas) { this.ecossistemas = ecossistemas; }
    public Integer getAnosExperiencia() { return anosExperiencia; }
    public void setAnosExperiencia(Integer anosExperiencia) { this.anosExperiencia = anosExperiencia; }
    public BigDecimal getValorSessao() { return valorSessao; }
    public void setValorSessao(BigDecimal valorSessao) { this.valorSessao = valorSessao; }
    public Integer getDuracaoSessaoMinutos() { return duracaoSessaoMinutos; }
    public void setDuracaoSessaoMinutos(Integer duracaoSessaoMinutos) { this.duracaoSessaoMinutos = duracaoSessaoMinutos; }
    public String getFotoUrl() { return fotoUrl; }
    public void setFotoUrl(String fotoUrl) { this.fotoUrl = fotoUrl; }
    public String getFotoArquivo() { return fotoArquivo; }
    public void setFotoArquivo(String fotoArquivo) { this.fotoArquivo = fotoArquivo; }
    public String getVideoUrl() { return videoUrl; }
    public void setVideoUrl(String videoUrl) { this.videoUrl = videoUrl; }
    public String getLinkedinUrl() { return linkedinUrl; }
    public void setLinkedinUrl(String linkedinUrl) { this.linkedinUrl = linkedinUrl; }
    public String getCidade() { return cidade; }
    public void setCidade(String cidade) { this.cidade = cidade; }
    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
    public String getCargoAtual() { return cargoAtual; }
    public void setCargoAtual(String cargoAtual) { this.cargoAtual = cargoAtual; }
    public String getWhatsapp() { return whatsapp; }
    public void setWhatsapp(String whatsapp) { this.whatsapp = whatsapp; }
    public boolean isCompartilharWhatsapp() { return Boolean.TRUE.equals(compartilharWhatsapp); }
    public void setCompartilharWhatsapp(Boolean compartilharWhatsapp) { this.compartilharWhatsapp = compartilharWhatsapp; }
    public Instant getCriadoEm() { return criadoEm; }
    public void setCriadoEm(Instant criadoEm) { this.criadoEm = criadoEm; }

    // O número que pode ser mostrado à outra parte de uma mentoria confirmada (ou null)
    public String whatsappCompartilhado() { return isCompartilharWhatsapp() ? whatsapp : null; }
}
