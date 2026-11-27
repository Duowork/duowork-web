import { Document, Image, Page, StyleSheet, View } from "@react-pdf/renderer";
import type { Row } from "../document";
import type { PayslipView } from "../payslip";
import { FONT_FAMILY } from "./fonts";
import Line from "./Line";
import PdfMark from "./PdfMark";

/** Keep in step with components/tools/PayslipPaper.tsx, its on-screen twin. */

const CARBON = "#222222";
const MUTED = "#6b6b6b";
const HAIRLINE = "#e4e4e4";

const styles = StyleSheet.create({
  // No lineHeight here or on any View; see Line.tsx.
  page: { padding: 48, paddingBottom: 64, fontFamily: FONT_FAMILY, fontSize: 9.5, color: CARBON },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 18,
    borderBottomWidth: 1.5,
    borderBottomColor: CARBON,
  },
  logo: { maxHeight: 44, maxWidth: 140, objectFit: "contain", objectPositionX: 0, marginBottom: 8 },
  businessName: { fontWeight: 600, fontSize: 13, lineHeight: 1.3, marginBottom: 3 },
  title: { fontWeight: 600, fontSize: 26, lineHeight: 1.1, textAlign: "right" },
  right: { textAlign: "right" },
  muted: { color: MUTED },
  label: { fontSize: 8, fontWeight: 500, color: MUTED, marginBottom: 3 },
  people: { flexDirection: "row", marginTop: 20, marginBottom: 24 },
  employeeName: { fontWeight: 600, fontSize: 12 },
  metaValue: { fontWeight: 500, fontSize: 10, marginBottom: 6 },
  columns: { flexDirection: "row" },
  column: { flex: 1 },
  columnGap: { width: 24 },
  columnHead: { borderBottomWidth: 0.75, borderBottomColor: CARBON, paddingBottom: 5 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 0.75,
    borderBottomColor: HAIRLINE,
  },
  rowLabel: { flex: 1, paddingRight: 8 },
  total: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 },
  strong: { fontWeight: 600 },
  net: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 18,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: CARBON,
    borderRadius: 3,
  },
  netLabel: { fontWeight: 500, color: "#ffffff" },
  netValue: { fontWeight: 600, fontSize: 15, color: "#ffffff" },
  notes: { marginTop: 18 },
  signature: { position: "absolute", right: 48, bottom: 26 },
});

function Column({ title, rows, totalLabel, total }: { title: string; rows: Row[]; totalLabel: string; total: string }) {
  return (
    <View style={styles.column}>
      <View style={styles.columnHead}>
        <Line style={[styles.label, { marginBottom: 0 }]}>{title}</Line>
      </View>
      {rows.length === 0 && (
        <View style={styles.row}>
          <Line style={styles.muted}>None</Line>
        </View>
      )}
      {rows.map((row, index) => (
        <View key={`${row.label}-${index}`} style={styles.row} wrap={false}>
          <Line style={styles.rowLabel}>{row.label}</Line>
          <Line>{row.value}</Line>
        </View>
      ))}
      <View style={styles.total} wrap={false}>
        <Line style={styles.strong}>{totalLabel}</Line>
        <Line style={styles.strong}>{total}</Line>
      </View>
    </View>
  );
}

export default function PayslipPdf({ view, brand = null }: { view: PayslipView; brand?: string | null }) {
  return (
    <Document title={`Payslip ${view.employee.name} ${view.period}`} author={view.employer.name}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={{ maxWidth: 280 }}>
            {view.logo && <Image src={view.logo} style={styles.logo} />}
            <Line style={styles.businessName}>{view.employer.name}</Line>
            {view.employer.lines.map((line, index) => (
              <Line key={index} style={styles.muted}>{line}</Line>
            ))}
          </View>
          <View>
            <Line style={styles.title}>Payslip</Line>
            <Line style={[styles.right, styles.muted, { fontSize: 10, marginTop: 4 }]}>{view.period}</Line>
            <Line style={[styles.right, styles.label]}>Private and confidential</Line>
          </View>
        </View>

        <View style={styles.people}>
          <View style={{ flex: 1, paddingRight: 16 }}>
            <Line style={styles.label}>Employee</Line>
            <Line style={styles.employeeName}>{view.employee.name}</Line>
            {view.employee.details.map((row) => (
              <Line key={row.label} style={styles.muted}>{`${row.label}: ${row.value}`}</Line>
            ))}
          </View>
          <View style={{ width: 150 }}>
            {view.meta.map((row) => (
              <View key={row.label}>
                <Line style={styles.label}>{row.label}</Line>
                <Line style={styles.metaValue}>{row.value}</Line>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.columns}>
          <Column title="Earnings" rows={view.earnings} totalLabel="Total earnings" total={view.totalEarnings} />
          <View style={styles.columnGap} />
          <Column
            title="Deductions"
            rows={view.deductions}
            totalLabel="Total deductions"
            total={view.totalDeductions}
          />
        </View>

        <View style={styles.net} wrap={false}>
          <Line style={styles.netLabel}>Net pay</Line>
          <Line style={styles.netValue}>{view.netPay}</Line>
        </View>

        {view.notes !== "" && (
          <View style={styles.notes}>
            <Line style={styles.label}>Notes</Line>
            <Line style={styles.muted}>{view.notes}</Line>
          </View>
        )}

        <View style={styles.signature} fixed>
          <PdfMark brand={brand} width={66} />
        </View>
      </Page>
    </Document>
  );
}
