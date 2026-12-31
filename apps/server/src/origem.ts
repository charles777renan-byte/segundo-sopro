/** Só páginas abertas deste computador. Sem isto, qualquer site poderia falar com o servidor. */
export function ehDaqui(origem: string | null | undefined): boolean {
  // Programas, como os testes, não dizem a origem; navegadores sempre dizem
  if (!origem) return true;
  try {
    return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(origem).hostname);
  } catch {
    return false;
  }
}
