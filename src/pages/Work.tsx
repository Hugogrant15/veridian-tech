import { PageHeader } from "../components/PageHeader";
import { PortfolioWall } from "../components/HeaderVisuals";
import { Accent, Seo } from "../components/ui";
import { WorkSection } from "../sections/WorkSection";
import { ProductsSection } from "../sections/ProductsSection";
import { CtaBand } from "../sections/CtaBand";

export default function Work() {
  return (
    <>
      <Seo
        title="Our work | Veridian Tech Innovations Ltd"
        description="Client websites and custom operational platforms designed and built by Veridian Tech, plus the products we run ourselves."
      />
      <PageHeader
        tone="dark"
        visual={<PortfolioWall />}
        eyebrow="Our work"
        title={
          <>
            Work we have <Accent tone="dark">shipped.</Accent>
          </>
        }
        sub="Every project below is a real business we designed and built for — from public catalogues to private operational platforms."
      />
      <WorkSection showAllLink={false} heading={false} />
      <ProductsSection />
      <CtaBand />
    </>
  );
}
