import type { Thing, WithContext } from "schema-dts";

/** <script type="application/ld+json"> with `<` escaped (public prd 10). */
export function JsonLd({ data }: { data: WithContext<Thing> | WithContext<Thing>[] }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
