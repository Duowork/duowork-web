import DuoworkLockup from "./DuoworkLockup";

const SIZES = {
  regular: { lockup: "w-[84px]", logo: "max-h-9 max-w-[128px]" },
  small: { lockup: "w-[64px]", logo: "max-h-7 max-w-[96px]" },
};

/**
 * The mark in the bottom-right corner of every printout: the visitor's own
 * logo if they've added one, otherwise Duowork's. Its PDF twin is PdfMark.
 */
export default function PrintoutMark({
  brand,
  size = "regular",
  className = "",
}: {
  brand: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  if (!brand) return <DuoworkLockup className={`${SIZES[size].lockup} ${className}`} />;

  return (
    <img
      src={brand}
      alt="Your logo"
      className={`block h-auto w-auto object-contain ${SIZES[size].logo} ${className}`}
    />
  );
}
