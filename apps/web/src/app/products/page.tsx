import Link from "next/link";
import type { Metadata } from "next";
import * as s from "./products.css";

export const metadata: Metadata = {
  title: "Explore Wyatt | People, work, and operations",
  description: "Explore how Wyatt is designed to support the people and operations behind your organization.",
};

const productAreas = [
  {
    number: "01",
    title: "People",
    description: "People, roles, and relationships—made visible.",
  },
  {
    number: "02",
    title: "Work",
    description: "Bring everyday work into view across teams and responsibilities.",
  },
  {
    number: "03",
    title: "Operations",
    description: "Give your organization’s structure and shared practices a place to take shape.",
  },
] as const;

const organizationFits = [
  {
    eyebrow: "Small teams",
    title: "Move with the team you have.",
    description: "Bring people and daily operations into clearer view, with room to grow into new ways of working.",
    detail: "For owner-led teams and growing businesses",
    tone: "sand",
  },
  {
    eyebrow: "Mission-led",
    title: "Keep the mission at the center.",
    description: "Shape a workspace around the language, structure, and communities behind your mission.",
    detail: "For nonprofits and community organizations",
    tone: "lavender",
  },
  {
    eyebrow: "Multi-team",
    title: "Give complexity a clear shape.",
    description: "Explore how distinct teams, responsibilities, and ways of working could fit together.",
    detail: "For larger and multi-department organizations",
    tone: "blue",
  },
  {
    eyebrow: "Public service",
    title: "Make the structure serve the public.",
    description: "Consider how teams and responsibilities could map to your public-service context.",
    detail: "For public-sector and civic organizations",
    tone: "green",
  },
] as const;

const competitors = [
  {
    name: "BambooHR",
    category: "HR platform for small and growing organizations",
    pricing: "$10.25–$25 per employee/month for U.S. teams over 25. For 25 or fewer, listed flat plans range from $250–$650/month. Payroll, benefits, and time tracking are add-ons.",
    friction: "Some reviewers report limits in customization and reporting depth. Experiences vary by workflow and plan.",
    sources: [
      { label: "Pricing", href: "https://www.bamboohr.com/pricing/" },
      { label: "G2 reviews", href: "https://www.g2.com/products/bamboohr/reviews?page=9&qs=pros-and-cons" },
    ],
  },
  {
    name: "Rippling",
    category: "Modular HR, IT, and workforce platform",
    pricing: "Custom quote based on the services selected; the public pricing page does not list fixed prices.",
    friction: "Reviewers mention add-on costs, setup effort, reporting complexity, and slower support on some issues.",
    sources: [
      { label: "Pricing", href: "https://www.rippling.com/pricing" },
      { label: "Capterra reviews", href: "https://www.capterra.com/p/172127/Rippling/reviews/" },
    ],
  },
  {
    name: "Deel",
    category: "Global HR and employment services",
    pricing: "Starting prices vary by service: HR Core $5/person/month; contractors $49/contractor/month; U.S. PEO $125/employee/month; EOR $599/employee/month.",
    friction: "A small review synthesis calls out reporting depth, support delays, and pricing transparency as areas buyers may want to check.",
    sources: [
      { label: "Pricing", href: "https://www.deel.com/pricing/" },
      { label: "TrustRadius reviews", href: "https://www.trustradius.com/products/deel/reviews/all" },
    ],
  },
  {
    name: "Workday",
    category: "Enterprise human capital management",
    pricing: "No list price was shown on the product page reviewed; request a quote scoped to your organization and implementation.",
    friction: "Implementation reviews describe complex configuration and reporting that can require experienced administrators or consultants.",
    sources: [
      { label: "Product overview", href: "https://www.workday.com/en-us/products/human-capital-management.html" },
      { label: "G2 implementation guide", href: "https://www.g2.com/articles/workday-hcm-implementation" },
    ],
  },
] as const;

export default function ProductsPage() {
  return (
    <>
      <a className={s.skipLink} href="#products-main">Skip to main content</a>
      <header className={s.navbar}>
        <div className={s.navInner}>
          <Link className={s.wordmark} href="/" aria-label="Wyatt home">Wyatt</Link>
          <nav className={s.navLinks} aria-label="Main navigation">
            <Link className={s.navLink} href="#product-areas">Product areas</Link>
            <Link className={s.navLink} href="#fit">Find your fit</Link>
            <Link className={s.navLink} href="#cost-guide">Cost guide</Link>
            <Link className={s.navSignIn} href="/login">Sign in</Link>
          </nav>
        </div>
      </header>

      <main className={s.main} id="products-main" tabIndex={-1}>
        <section className={s.hero} aria-labelledby="products-title">
          <div className={s.heroCopy}>
            <p className={s.eyebrow}><span className={s.eyebrowMark} /> Built for the way your organization moves</p>
            <h1 className={s.heroTitle} id="products-title">Make the way you work your advantage.</h1>
            <p className={s.heroLede}>
              A stronger operating foundation starts with seeing how people, responsibilities, and everyday work fit together.
            </p>
            <div className={s.heroActions}>
              <Link className={s.primaryAction} href="/login?next=%2Fonboarding%2Forganization">Create a workspace</Link>
              <Link className={s.textAction} href="#product-areas">Explore product areas <span aria-hidden="true">↓</span></Link>
            </div>
            <p className={s.heroNote}>One workspace. Shaped around your organization.</p>
          </div>

          <div className={s.previewWrap}>
            <div className={s.heroImage} role="img" aria-label="Abstract blue light forms, representing connected teams and work." />
            <p className={s.previewCaption}>PEOPLE &nbsp; / &nbsp; WORK &nbsp; / &nbsp; OPERATIONS</p>
          </div>
        </section>

        <section className={s.areasSection} id="product-areas" aria-labelledby="areas-title">
          <div className={s.sectionIntro}>
            <p className={s.sectionEyebrow}>THE WYATT WORKSPACE</p>
            <h2 className={s.sectionTitle} id="areas-title">See the whole organization. Act on what matters.</h2>
            <p className={s.sectionLede}>Three lenses for understanding the people and systems that move your organization forward.</p>
          </div>
          <ul className={s.areaGrid}>
            {productAreas.map((area) => (
              <li className={s.areaCard} key={area.title}>
                <div className={s.areaCardTop}>
                  <span className={s.areaNumber}>{area.number}</span>
                </div>
                <h3 className={s.areaTitle}>{area.title}</h3>
                <p className={s.areaDescription}>{area.description}</p>
              </li>
            ))}
          </ul>
          <div className={s.customizationNote}>
            <span className={s.customizationSpark} aria-hidden="true">✳</span>
            <p><strong>Your organization sets the terms.</strong> The product direction is built around reflecting your brand, terminology, and structure.</p>
          </div>
        </section>

        <section className={s.fitSection} id="fit" aria-labelledby="fit-title">
          <div className={s.fitIntro}>
            <div>
              <p className={s.sectionEyebrow}>BUILT FOR YOUR CONTEXT</p>
              <h2 className={s.sectionTitle} id="fit-title">Different realities. One adaptable foundation.</h2>
            </div>
            <p className={s.sectionLede}>A few of the environments we’re designing for. The best fit and workflows are still being validated.</p>
          </div>
          <ul className={s.fitGrid}>
            {organizationFits.map((fit) => (
              <li className={`${s.fitCard} ${s[fit.tone]}`} key={fit.eyebrow}>
                <p className={s.fitEyebrow}>{fit.eyebrow}</p>
                <h3 className={s.fitTitle}>{fit.title}</h3>
                <p className={s.fitDescription}>{fit.description}</p>
                <p className={s.fitDetail}>{fit.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={s.costSection} id="cost-guide" aria-labelledby="cost-title">
          <div className={s.costIntro}>
            <div>
              <p className={s.sectionEyebrow}>BUY WITH YOUR EYES OPEN</p>
              <h2 className={s.sectionTitle} id="cost-title">The real cost is the whole picture.</h2>
            </div>
            <p className={s.sectionLede}>Compare public pricing with the add-ons, implementation effort, and reported friction worth asking about.</p>
          </div>

          <div className={s.competitorGrid}>
            {competitors.map((competitor) => (
              <article className={s.competitorCard} key={competitor.name}>
                <div className={s.competitorHeader}>
                  <h3 className={s.competitorName}>{competitor.name}</h3>
                  <p className={s.competitorCategory}>{competitor.category}</p>
                </div>
                <div className={s.competitorInfo}>
                  <div>
                    <h4 className={s.infoLabel}>Public pricing snapshot</h4>
                    <p className={s.infoText}>{competitor.pricing}</p>
                  </div>
                  <div>
                    <h4 className={s.infoLabel}>Reported tradeoffs to explore</h4>
                    <p className={s.infoText}>{competitor.friction}</p>
                  </div>
                </div>
                <p className={s.sourceLinks}>
                  {competitor.sources.map((source, index) => (
                    <span key={source.label}>
                      {index > 0 ? <span aria-hidden="true"> · </span> : null}
                      <a className={s.sourceLink} href={source.href} target="_blank" rel="noreferrer">{competitor.name} {source.label}<span className={s.srOnly}> (opens in a new tab)</span></a>
                    </span>
                  ))}
                </p>
              </article>
            ))}
          </div>
          <p className={s.comparisonNote}>
            Snapshot checked November 13, 2026. Prices are public U.S. list or starting prices where available; actual quotes depend on scope, region, headcount, and selected services. Review themes summarize individual experiences and are not universal. These products do not have identical scope.
          </p>

          <div className={s.wyattPricing}>
            <div className={s.pricingBadge}>Wyatt pricing</div>
            <div className={s.wyattPricingCopy}>
              <h3>Plan details are being finalized.</h3>
              <p>We’re shaping a clear view of how organization size, selected workflows, setup, and support may affect total cost.</p>
            </div>
            <span className={s.toConfirm}>To be confirmed</span>
          </div>
        </section>

        <section className={s.finalCta} aria-labelledby="cta-title">
          <div>
            <p className={s.sectionEyebrow}>LEAD THE WAY YOUR ORGANIZATION WORKS</p>
            <h2 className={s.ctaTitle} id="cta-title">Set a stronger foundation.</h2>
            <p className={s.ctaDescription}>Start a workspace and help shape a more adaptable foundation for people operations.</p>
          </div>
          <Link className={s.primaryAction} href="/login?next=%2Fonboarding%2Forganization">Create a workspace <span aria-hidden="true">↗</span></Link>
        </section>
      </main>
    </>
  );
}
