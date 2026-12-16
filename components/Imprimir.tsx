"use client";
import { Printer } from "lucide-react";
export default function Imprimir() {
  return (
    <button onClick={() => window.print()} className="secondary print:hidden">
      <Printer size={16} />
      Imprimir ou salvar PDF
    </button>
  );
}
