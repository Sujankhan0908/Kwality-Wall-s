import { PageHeader } from "@/components/page-header";
import { SectionCard } from "@/components/section-card";

/** Temporary page body for sections that are not built yet. */
export function SectionPending({ title, description }: { title: string; description: string }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <SectionCard>
        <p className="py-10 text-center text-sm text-muted-foreground">This section is not built yet.</p>
      </SectionCard>
    </>
  );
}
