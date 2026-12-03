import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Card, CardGrid } from "@/components/ui/Card";

const render = (element: React.ReactElement) => renderToStaticMarkup(element);

describe("Card", () => {
  it("renders only the title when nothing else is given", () => {
    const html = render(<Card title="Lisboa" />);

    expect(html).toContain("<h3");
    expect(html).toContain("Lisboa");
    expect(html).not.toMatch(/<a\s/);
    expect(html).not.toContain("<img");
  });

  it("does not require an image and renders one only when provided", () => {
    const withMedia = render(<Card title="Lisboa" media={<span data-media="foto" />} />);

    expect(withMedia).toContain('<span data-media="foto"></span>');
  });

  it("accepts different content for different uses", () => {
    const trip = render(
      <Card title="Férias em família" eyebrow="Planejada" footer={<span>Criador</span>}>
        <p>10 a 20 de janeiro</p>
      </Card>,
    );

    expect(trip).toContain("Planejada");
    expect(trip).toContain("10 a 20 de janeiro");
    expect(trip).toContain("Criador");
  });

  it("puts the link on the title so the card is reachable by keyboard", () => {
    const html = render(<Card title="Lisboa" href="/destinos/1" />);

    expect(html).toMatch(/<h3[^>]*><a[^>]*href="\/destinos\/1"[^>]*>Lisboa<\/a><\/h3>/);
    expect(html.match(/<a /g)).toHaveLength(1);
  });

  it("uses the requested heading level", () => {
    expect(render(<Card title="Lisboa" headingLevel={2} />)).toContain("<h2");
  });
});

describe("CardGrid", () => {
  it("wraps each card in a list item", () => {
    const html = render(
      <CardGrid aria-label="Destinos">
        <Card title="Lisboa" />
        <Card title="Porto" />
      </CardGrid>,
    );

    expect(html).toContain('<ul aria-label="Destinos"');
    expect(html.match(/<li /g)).toHaveLength(2);
  });
});
