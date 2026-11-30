package com.ponti.api.dto;

import com.ponti.api.model.TipoUsuario;
import jakarta.validation.constraints.NotNull;

// Pedido de convite: a startup convida um mentor, ou o mentor convida uma startup.
// Só entram os campos que o cliente pode escolher; id, status e datas quem define é o servidor.
// Se enviadoPor não vier, vale STARTUP.
public record NovoConvite(
        @NotNull(message = "Escolha a startup.")
        Long startupId,
        @NotNull(message = "Escolha o mentor.")
        Long mentorId,
        TipoUsuario enviadoPor) {
}
