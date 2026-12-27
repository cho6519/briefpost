import { resolveBlogCategory } from "@/config/categories";
import LoanRefinanceCalculator from "./LoanRefinanceCalculator";
import VatEstimatorCalculator from "./VatEstimatorCalculator";
import WeeklyHolidayPayCalculator from "./WeeklyHolidayPayCalculator";
import DurunuriCalculator from "./DurunuriCalculator";
import SoloBizInsuranceCalculator from "./SoloBizInsuranceCalculator";
import AiRoiCalculator from "./AiRoiCalculator";

interface EmbeddedToolWidgetProps {
  category: string;
  title: string;
}

export default function EmbeddedToolWidget({ category, title }: EmbeddedToolWidgetProps) {
  const resolved = resolveBlogCategory(category, title);

  if (resolved.slug === "tax") {
    return <VatEstimatorCalculator />;
  }
  if (resolved.slug === "operations") {
    if (/1인\s*사업자|건강보험|건보료|산재보험|자영업자\s*고용보험/i.test(title)) {
      return <SoloBizInsuranceCalculator />;
    }
    if (/4대보험|두루누리|고용보험/i.test(title)) {
      return <DurunuriCalculator />;
    }
    return <WeeklyHolidayPayCalculator />;
  }
  if (resolved.slug === "subsidy") {
    if (/두루누리|4대보험|고용보험/i.test(title)) {
      return <DurunuriCalculator />;
    }
    if (/1인\s*사업자|건강보험|건보료/i.test(title)) {
      return <SoloBizInsuranceCalculator />;
    }
    if (/대출|대환|융자/i.test(title)) {
      return <LoanRefinanceCalculator />;
    }
    return null;
  }
  if (resolved.slug === "digital-work") {
    return <AiRoiCalculator />;
  }
  return <LoanRefinanceCalculator />;
}
