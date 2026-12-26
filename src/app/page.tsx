import { WorkbenchClient } from "@/components/WorkbenchClient";
import { WORKLOAD_TEMPLATES } from "@/lib/templates";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const { template } = await searchParams;
  const matched = template
    ? WORKLOAD_TEMPLATES.find((t) => t.key === template)?.input
    : undefined;

  return <WorkbenchClient initialWorkload={matched} />;
}
