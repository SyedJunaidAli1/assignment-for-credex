import { getPublicReport } from "@/db/queries/reports";
import { renderReportOgImage } from "@/lib/reports/og-image";

export const alt = "TokenWise savings report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReport(id);
  return renderReportOgImage(report);
}
