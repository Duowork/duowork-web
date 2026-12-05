import PayslipEditor from "../../components/tools/PayslipEditor";
import ToolPage from "../../components/tools/ToolPage";

export default function PayslipGenerator() {
  return (
    <ToolPage slug="payslip-generator">
      <PayslipEditor />
    </ToolPage>
  );
}
