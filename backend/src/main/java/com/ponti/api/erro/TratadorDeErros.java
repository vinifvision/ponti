package com.ponti.api.erro;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import org.hibernate.exception.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.lang.NonNull;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

// Transforma todo erro da API no formato único de Problems (Problem Details), em português.
// Erros de validação trazem também a lista "campos": [{ "campo": "...", "mensagem": "..." }].
@RestControllerAdvice
public class TratadorDeErros extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(TratadorDeErros.class);

    // @Valid no corpo da requisição
    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(@NonNull MethodArgumentNotValidException ex,
                                                                  @NonNull HttpHeaders headers,
                                                                  @NonNull HttpStatusCode status,
                                                                  @NonNull WebRequest request) {
        List<Map<String, String>> campos = ex.getBindingResult().getFieldErrors().stream()
                .sorted(Comparator.comparing(FieldError::getField))
                .map(TratadorDeErros::campo)
                .toList();
        List<String> gerais = ex.getBindingResult().getGlobalErrors().stream()
                .map(e -> e.getDefaultMessage())
                .toList();
        return validacao(campos, gerais, request);
    }

    // Validação de parâmetros e listas (ex.: lista de faixas da disponibilidade)
    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(@NonNull HandlerMethodValidationException ex,
                                                                            @NonNull HttpHeaders headers,
                                                                            @NonNull HttpStatusCode status,
                                                                            @NonNull WebRequest request) {
        List<String> mensagens = ex.getAllErrors().stream().map(e -> e.getDefaultMessage()).toList();
        return validacao(List.of(), mensagens, request);
    }

    // JSON mal formado ou valor de tipo errado (ex.: texto onde se espera número)
    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(@NonNull HttpMessageNotReadableException ex,
                                                                  @NonNull HttpHeaders headers,
                                                                  @NonNull HttpStatusCode status,
                                                                  @NonNull WebRequest request) {
        ProblemDetail problema = Problemas.criar(HttpStatus.BAD_REQUEST,
                "O corpo da requisição tem um formato inválido. Confira os tipos dos campos.", rota(request));
        return ResponseEntity.badRequest().body(problema);
    }

    // Arquivo maior que o limite (10 MB). O próprio servidor corta o envio antes de chegar nas regras
    // do AnexoService, então a mensagem em português é montada aqui.
    @Override
    protected ResponseEntity<Object> handleMaxUploadSizeExceededException(@NonNull MaxUploadSizeExceededException ex,
                                                                          @NonNull HttpHeaders headers,
                                                                          @NonNull HttpStatusCode status,
                                                                          @NonNull WebRequest request) {
        ProblemDetail problema = Problemas.criar(HttpStatus.PAYLOAD_TOO_LARGE,
                "Cada arquivo pode ter até 10 MB.", rota(request));
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).body(problema);
    }

    // Regra do banco quebrada (ex.: convite repetido para o mesmo par, criado por dois cliques ao mesmo tempo).
    // O detalhe técnico vai só para o log, nunca para a resposta.
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Object> integridade(DataIntegrityViolationException ex, WebRequest request) {
        log.warn("Violação de integridade em {}: {}", rota(request), resumoSemDados(ex));
        ProblemDetail problema = Problemas.criar(HttpStatus.CONFLICT,
                "Não foi possível salvar porque já existe um registro igual. Atualize a página e confira.", rota(request));
        return ResponseEntity.status(HttpStatus.CONFLICT).body(problema);
    }

    // Qualquer erro não previsto: registra no log e não expõe detalhes internos
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Object> inesperado(Exception ex, WebRequest request) {
        log.error("Erro inesperado em {}", rota(request), ex);
        ProblemDetail problema = Problemas.criar(HttpStatus.INTERNAL_SERVER_ERROR,
                "Ocorreu um erro inesperado. Tente novamente.", rota(request));
        return ResponseEntity.internalServerError().body(problema);
    }

    // Todo erro tratado pelo Spring (404, 405, ResponseStatusException...) passa aqui antes de virar resposta:
    // garante título em português e o campo "message".
    @Override
    protected ResponseEntity<Object> createResponseEntity(Object body, @NonNull HttpHeaders headers,
                                                          @NonNull HttpStatusCode statusCode,
                                                          @NonNull WebRequest request) {
        if (body instanceof ProblemDetail problema) {
            HttpStatus status = HttpStatus.resolve(statusCode.value());
            if (status != null) {
                problema.setTitle(Problemas.titulo(status));
            }
            String detalhe = problema.getDetail() != null ? problema.getDetail() : problema.getTitle();
            problema.setDetail(detalhe);
            problema.setProperty("message", detalhe);
        }
        return super.createResponseEntity(body, headers, statusCode, request);
    }

    private ResponseEntity<Object> validacao(List<Map<String, String>> campos, List<String> gerais, WebRequest request) {
        String primeira = !campos.isEmpty()
                ? campos.get(0).get("campo") + ": " + campos.get(0).get("mensagem")
                : gerais.stream().findFirst().orElse("Dados inválidos");
        ProblemDetail problema = Problemas.criar(HttpStatus.BAD_REQUEST, primeira, rota(request));
        problema.setProperty("campos", campos);
        if (!gerais.isEmpty()) {
            problema.setProperty("erros", gerais);
        }
        return ResponseEntity.badRequest().body(problema);
    }

    private static Map<String, String> campo(FieldError erro) {
        return Map.of("campo", erro.getField(), "mensagem", String.valueOf(erro.getDefaultMessage()));
    }

    // LGPD: a mensagem do banco costuma trazer o valor repetido (ex.: "Key (email)=(ana@gmail.com) already
    // exists"). No log fica só o nome da regra quebrada ou o tipo do erro, nunca o dado da pessoa.
    static String resumoSemDados(Throwable ex) {
        for (Throwable causa = ex; causa != null; causa = causa.getCause()) {
            if (causa instanceof ConstraintViolationException violacao && violacao.getConstraintName() != null) {
                return "regra " + violacao.getConstraintName();
            }
            if (causa.getCause() == causa) {
                break;
            }
        }
        Throwable raiz = ex;
        while (raiz.getCause() != null && raiz.getCause() != raiz) {
            raiz = raiz.getCause();
        }
        return raiz.getClass().getSimpleName();
    }

    private static String rota(WebRequest request) {
        return request instanceof ServletWebRequest servlet ? servlet.getRequest().getRequestURI() : null;
    }
}
