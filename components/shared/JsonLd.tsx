type JsonLdValue = Record<string, unknown> | Record<string, unknown>[];

/** Renders schema.org structured data as a safe application/ld+json script. */
export default function JsonLd({ data }: { data: JsonLdValue }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
