import type { HomeTrustCard } from "@/src/services/catalog";

export default function TrustCard({ trustCard }: { trustCard: HomeTrustCard }) {
  return (
    <section className="flex items-center gap-6">
      <div>{trustCard.icon}</div>
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold">{trustCard.name}</h3>
        <p className="text-sm text-muted-foreground">{trustCard.description}</p>
      </div>
    </section>
  );
}
