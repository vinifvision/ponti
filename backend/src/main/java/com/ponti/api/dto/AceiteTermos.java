package com.ponti.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Corpo de POST /conta/aceite-termos: a versão dos termos que a pessoa leu e aceitou
public record AceiteTermos(@NotBlank @Size(max = 20) String versaoTermos) {
}
