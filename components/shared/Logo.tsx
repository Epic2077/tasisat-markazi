import Image from "next/image";

interface LogoProps {
  width: number;
  height: number;
}

export default function Logo({ width, height }: LogoProps) {
  return (
    <Image
      src={"/tasisatmarkazi.png"}
      alt="Logo"
      width={width}
      height={height}
    />
  );
}
