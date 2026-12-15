"use client";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="btn-primary">
      Imprimir / Salvar PDF
    </button>
  );
}
