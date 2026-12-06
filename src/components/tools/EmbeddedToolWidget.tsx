import { resolveBlogCategory } from "@/config/categories";
import LoanRefinanceCalculator from "./LoanRefinanceCalculator";
import VatEstimatorCalculator from "./VatEstimatorCalculator";
import WeeklyHolidayPayCalculator from "./WeeklyHolidayPayCalculator";
import DurunuriCalculator from "./DurunuriCalculator";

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
    if (/4대보험|두루누리|고용보험/i.test(title)) {
      return <DurunuriCalculator />;
    }
    return <WeeklyHolidayPayCalculator />;
  }
  if (resolved.slug === "finance") {
    return <LoanRefinanceCalculator />;
  }
  return <DurunuriCalculator />;
}
