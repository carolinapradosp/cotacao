import Image from "next/image";

type LogoPradoProps = {
  fundo?: "claro" | "escuro";
  largura?: number;
};

export default function LogoPrado({
  fundo = "claro",
  largura = 160,
}: LogoPradoProps) {
  return (
    <Image
      loading="eager"
      src="/images/prado-seguros.png"
      alt="Prado Seguros"
      width={2001}
      height={786}
      sizes={`${largura}px`}
      style={{
        width: largura,
        maxWidth: "100%",
        height: "auto",
        filter: fundo === "escuro" ? "brightness(0) invert(1)" : undefined,
      }}
    />
  );
}
