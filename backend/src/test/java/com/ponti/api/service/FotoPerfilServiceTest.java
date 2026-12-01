package com.ponti.api.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

// O tipo da foto vem dos primeiros bytes do arquivo, não do nome.
class FotoPerfilServiceTest {

    @Test
    void reconhecePngJpgEWebp() {
        assertThat(FotoPerfilService.extensaoDoConteudo(new byte[] {(byte) 0x89, 0x50, 0x4E, 0x47, 0})).isEqualTo("png");
        assertThat(FotoPerfilService.extensaoDoConteudo(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0})).isEqualTo("jpg");
        byte[] webp = {'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P', 0};
        assertThat(FotoPerfilService.extensaoDoConteudo(webp)).isEqualTo("webp");
    }

    @Test
    void recusaOResto() {
        assertThat(FotoPerfilService.extensaoDoConteudo("GIF89a".getBytes())).isNull();
        assertThat(FotoPerfilService.extensaoDoConteudo(new byte[] {'%', 'P', 'D', 'F'})).isNull();
        assertThat(FotoPerfilService.extensaoDoConteudo(new byte[0])).isNull();
        byte[] riffSemWebp = {'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'A', 'V', 'E'};
        assertThat(FotoPerfilService.extensaoDoConteudo(riffSemWebp)).isNull();
    }
}
