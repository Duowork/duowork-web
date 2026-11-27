import { Image } from "@react-pdf/renderer";
import PdfLockup from "./PdfLockup";

/**
 * The bottom-right mark in a PDF: the visitor's logo, or Duowork's lockup.
 * Keep in step with components/tools/PrintoutMark.tsx.
 */
export default function PdfMark({ brand, width }: { brand?: string | null; width: number }) {
  if (!brand) return <PdfLockup width={width} />;

  return (
    <Image
      src={brand}
      style={{ maxWidth: width * 1.5, maxHeight: width * 0.42, objectFit: "contain", objectPositionX: "100%" }}
    />
  );
}
