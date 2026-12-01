package com.ponti.api.model;

// O que foi feito. A lista cresce junto com o registro de auditoria (ex.: LGPD).
public enum AcaoAuditoria {
    BLOQUEAR_USUARIO, DESBLOQUEAR_USUARIO,
    // LGPD: aceite dos termos no cadastro, download dos dados pela pessoa e exclusão da conta
    ACEITAR_TERMOS, BAIXAR_DADOS, EXCLUIR_CONTA,
    // Segurança: senha errada no login de uma conta que existe (ver LoginService)
    LOGIN_FALHOU
}
