// Nome do arquivo de "Baixar meus dados", com a data para um download não sobrescrever o outro
export function nomeArquivoMeusDados(hoje: Date = new Date()): string {
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `ponti-meus-dados-${ano}-${mes}-${dia}.json`;
}

// Salva um arquivo no computador da pessoa (link temporário que o navegador "clica" sozinho)
export function salvarArquivo(conteudo: Blob, nome: string): void {
  const url = URL.createObjectURL(conteudo);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.click();
  URL.revokeObjectURL(url);
}
