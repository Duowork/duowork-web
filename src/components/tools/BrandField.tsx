import { BRANDING } from "../../data/tool-notes";
import LogoField from "./LogoField";
import { FieldGroup } from "./fields";

/**
 * The optional logo for the bottom-right corner of the printout. Empty means
 * Duowork's mark. `suggestion` is a logo the tool already has, such as the
 * business logo on an invoice, offered as a one-tap fill.
 */
export default function BrandField({
  value,
  onChange,
  suggestion = null,
}: {
  value: string | null;
  onChange: (logo: string | null) => void;
  suggestion?: string | null;
}) {
  return (
    <FieldGroup legend={BRANDING.legend}>
      <LogoField
        value={value}
        onChange={onChange}
        label={BRANDING.label}
        hint={BRANDING.hint}
        addLabel={BRANDING.addLabel}
        suggestion={{ label: BRANDING.useAbove, value: suggestion }}
      />
    </FieldGroup>
  );
}
