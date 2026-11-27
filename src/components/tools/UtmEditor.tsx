import { ArrowSquareOut, Copy, QrCode } from "@phosphor-icons/react";
import { UTM_CASE_NOTE, UTM_FIELD_NOTES, UTM_PROGRESS } from "../../data/tool-notes";
import { DRAFT_NOTICE } from "../../data/tools";
import { useDraft } from "../../hooks/useDraft";
import { useBrandLogo } from "../../hooks/useBrandLogo";
import { useFieldErrors } from "../../hooks/useFieldErrors";
import { copyText, downloadBlob, qrPngBlob } from "../../lib/tools/files";
import { qrColours, qrMatrix, QUIET_ZONE } from "../../lib/tools/qr";
import {
  buildUtmUrl,
  composeUtmUrl,
  createUtmDraft,
  isUtmPristine,
  REQUIRED_UTM,
  SAMPLE_UTM,
  validateUtm,
  type UtmDraft,
  type UtmField,
  type UtmResult,
} from "../../lib/tools/utm";
import BrandField from "./BrandField";
import PrintoutMark from "./PrintoutMark";
import QrImage from "./QrImage";
import ToolActions from "./ToolActions";
import Workbench from "./Workbench";
import { FieldGroup, TextField } from "./fields";

const LABEL = "text-[11px] font-medium tracking-[0.02em] text-ink-60";

/** The QR grid for a link, or null if it's too long for one code. */
function linkMatrix(url: string) {
  try {
    return qrMatrix(url, "M");
  } catch {
    return null;
  }
}

/** "a source", "a medium and a campaign name", for the progress note. */
function listMissing(fields: UtmField[]) {
  const names = fields.map((field) => `a ${UTM_FIELD_NOTES[field].label.toLowerCase()}`);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0];
}

function LinkPanel({ result, brand }: { result: UtmResult; brand: string | null }) {
  const finished = result.missing.length === 0;
  // No QR code of an unfinished link: it could end up printed.
  const matrix = finished ? linkMatrix(result.url) : null;

  return (
    <article
      aria-label="Your tracking link"
      className="dw-paper rounded-sm bg-white p-[clamp(20px,4vw,32px)] text-carbon shadow-mock"
    >
      <p className={`m-0 mb-2 ${LABEL}`}>{finished ? UTM_PROGRESS.finished : UTM_PROGRESS.soFar}</p>
      <p
        className={`m-0 rounded-lg border p-3 font-mono text-[13px] leading-relaxed break-all ${
          finished ? "border-hairline-strong" : "border-dashed border-ink-30 text-ink-80"
        }`}
      >
        {result.url}
      </p>
      {!finished && (
        <p className="mt-3 mb-0 rounded-xl bg-volt-tint p-3 text-[13px] text-ink-80">
          {UTM_PROGRESS.finish(listMissing(result.missing))}
        </p>
      )}

      {result.params.length > 0 && (
        <dl className="mt-5 mb-0 border-t border-carbon">
          {result.params.map(({ key, value, field }) => (
            <div
              key={key}
              className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-x-4 gap-y-0.5 border-b border-hairline-strong py-2.5"
            >
              <dt className="font-mono text-[13px]">{key}</dt>
              <dd className="m-0 text-right font-title text-[14px] font-medium wrap-anywhere">{value}</dd>
              <dd className="col-span-2 m-0 text-[13px] text-ink-60">{UTM_FIELD_NOTES[field].hint}</dd>
            </div>
          ))}
        </dl>
      )}

      {result.replaced.length > 0 && (
        <p className="mt-4 mb-0 text-[13px] text-ink-80">
          Your link already had {result.replaced.join(", ")}, so we replaced{" "}
          {result.replaced.length === 1 ? "it" : "them"} with the values above.
        </p>
      )}
      {result.inconsistent.length > 0 && (
        <p className="mt-4 mb-0 rounded-xl bg-volt-tint p-3 text-[13px] text-ink-80">{UTM_CASE_NOTE}</p>
      )}

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        {matrix ? (
          <div className="flex items-center gap-3">
            <QrImage matrix={matrix} label="QR code of your tracking link" className="w-[112px]" />
            <p className="m-0 max-w-[16ch] text-[13px] text-ink-60">Scan to test the link on your phone.</p>
          </div>
        ) : (
          <p className="m-0 text-[13px] text-ink-60">
            {finished ? "This link is too long for a QR code." : UTM_PROGRESS.qrLater}
          </p>
        )}
        <PrintoutMark brand={brand} />
      </div>
    </article>
  );
}

export default function UtmEditor() {
  const [draft, setDraft] = useDraft<UtmDraft>("duowork-tools:utm:v1", createUtmDraft);
  const [brand, setBrand] = useBrandLogo();

  const errors = validateUtm(draft);
  const { errorFor, touch, attempt, reset } = useFieldErrors(errors);

  const pristine = isUtmPristine(draft);
  // The preview builds as the visitor types; exports wait for the finished link.
  const result = pristine ? buildUtmUrl(SAMPLE_UTM) : composeUtmUrl(draft);

  const patch = (changes: Partial<UtmDraft>) =>
    setDraft((current) => ({ ...current, ...changes }));

  const requireLink = () => {
    const count = Object.keys(errors).length;
    if (count > 0) {
      attempt();
      window.setTimeout(() => {
        document.querySelector<HTMLElement>('#workbench [aria-invalid="true"]')?.focus();
      }, 50);
      throw new Error(
        `${count === 1 ? "One thing needs" : `${count} things need`} fixing before your link is ready.`,
      );
    }
    return buildUtmUrl(draft)!;
  };

  const tagField = (field: UtmField) => {
    const note = UTM_FIELD_NOTES[field];
    const listId = note.examples.length ? `utm-${field}-examples` : undefined;
    return (
      <div key={field}>
        <TextField
          label={note.label}
          optional={!REQUIRED_UTM.includes(field)}
          value={draft[field]}
          placeholder={note.examples[0] ?? ""}
          hint={note.examples.length ? `${note.hint} For example: ${note.examples.slice(0, 4).join(", ")}.` : note.hint}
          list={listId}
          onChange={(value) => patch({ [field]: value })}
          onBlur={() => touch(field)}
          error={errorFor(field)}
        />
        {listId && (
          <datalist id={listId}>
            {note.examples.map((example) => (
              <option key={example} value={example} />
            ))}
          </datalist>
        )}
      </div>
    );
  };

  const form = (
    <form noValidate onSubmit={(event) => event.preventDefault()} className="grid gap-8">
      <p className="m-0 text-[13px] text-paper-70">{DRAFT_NOTICE}</p>

      <FieldGroup legend="Where the link goes">
        <TextField
          label="Page address"
          inputMode="url"
          value={draft.url}
          placeholder="yourbusiness.com/menu"
          hint="Any parameters already on the link are kept as they are."
          onChange={(url) => patch({ url })}
          onBlur={() => touch("url")}
          error={errorFor("url")}
        />
      </FieldGroup>

      <FieldGroup legend="Where you're sharing it">
        {(["source", "medium", "campaign"] as UtmField[]).map(tagField)}
      </FieldGroup>

      <FieldGroup legend="Extra detail">{(["content", "term"] as UtmField[]).map(tagField)}</FieldGroup>

      <BrandField value={brand} onChange={setBrand} />
    </form>
  );

  return (
    <Workbench
      form={form}
      sampleNote={pristine ? "An example link. Yours replaces it as you type." : undefined}
      preview={
        result ? (
          <LinkPanel result={result} brand={brand} />
        ) : (
          <p className="dw-no-print m-0 rounded-sm border border-dashed border-paper-40 p-6 text-[15px] text-paper-70">
            {draft.url.trim() ? UTM_PROGRESS.badUrl(draft.url.trim()) : UTM_PROGRESS.start}
          </p>
        )
      }
      actions={
        <ToolActions
          primary={{
            label: "Copy link",
            icon: Copy,
            run: async () => {
              if (!(await copyText(requireLink().url))) {
                throw new Error("We couldn't reach your clipboard. Select the link in the preview and copy it instead.");
              }
              return "Link copied.";
            },
          }}
          secondary={[
            {
              label: "Download QR code",
              icon: QrCode,
              run: async () => {
                const matrix = linkMatrix(requireLink().url);
                if (!matrix) throw new Error("This link is too long for a QR code. Try a shorter page address.");
                downloadBlob(await qrPngBlob(matrix, qrColours("carbon"), QUIET_ZONE), "tracking-link-qr.png");
                return "Your QR code is downloading.";
              },
            },
            {
              label: "Test the link",
              icon: ArrowSquareOut,
              run: () => {
                window.open(requireLink().url, "_blank", "noopener,noreferrer");
                return "Opened in a new tab.";
              },
            },
          ]}
          onClear={() => {
            setDraft(createUtmDraft());
            reset();
          }}
        />
      }
    />
  );
}
