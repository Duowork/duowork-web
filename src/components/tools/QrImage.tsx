import { qrColours, qrPath, QUIET_ZONE, type QrColourId } from "../../lib/tools/qr";

/** A QR grid drawn as crisp vector squares, with its quiet zone. */
export default function QrImage({
  matrix,
  colourId = "carbon",
  label,
  className = "",
}: {
  matrix: boolean[][];
  colourId?: QrColourId;
  label: string;
  className?: string;
}) {
  const { dark, light } = qrColours(colourId);
  const size = matrix.length + QUIET_ZONE * 2;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      className={`block aspect-square ${className}`}
    >
      <rect width={size} height={size} fill={light} />
      <path d={qrPath(matrix)} fill={dark} />
    </svg>
  );
}
