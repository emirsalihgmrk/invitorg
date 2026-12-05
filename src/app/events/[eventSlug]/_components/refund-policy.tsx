interface RefundPolicyProps {
  refundPolicy: string;
}

export default function RefundPolicy({ refundPolicy }: RefundPolicyProps) {
  return (
    <section className="flex flex-col gap-3 border-t pt-6">
      <h2 className="font-serif text-2xl font-medium">İptal ve iade politikası</h2>
      <p className="text-sm leading-relaxed wrap-break-word whitespace-pre-line text-muted-foreground">
        {refundPolicy}
      </p>
    </section>
  );
}
