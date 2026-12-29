import { links, type Content } from "@/lib/content";
import { BeachArt, DeliveryArt, PentaArtArt, PipelineArt } from "./CardArt";
import { CopyEmail } from "./Client";
import { Deck, PauseButton, SmoothScroll, Timeline } from "./Motion";
import Payments from "./Payments";
import PlayButton from "./PlayButton";
import Stage from "./Stage";

const person = (t: Content) => ({
  "@context": "https://schema.org", "@type": "Person", name: "Yahia Wafi", jobTitle: t.hero.role,
  email: `mailto:${links.email}`, sameAs: [links.linkedin, links.github],
});
const Tags = ({ items }: { items: string[] }) => <ul className="tags">{items.map((s) => <li key={s}>{s}</li>)}</ul>;

export default function Site({ t }: { t: Content }) {
  const { more } = t;
  const cards = [
    { ...more.pentaart, url: links.pentaart, art: <PentaArtArt /> },
    { ...more.cicd, url: links.cicd, art: <PipelineArt /> },
    { ...more.sustaina, url: undefined, link: undefined, art: <DeliveryArt /> },
    { ...more.asplage, url: undefined, link: undefined, art: <BeachArt /> },
  ];
  const strip = t.background.skills.filter(([, , spoken]) => !spoken).flatMap(([, s]) => s);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person(t)) }} />
      <SmoothScroll />
      <a className="skip" href="#work">{t.skip}</a>
      <header className="nav">
        <nav aria-label={t.nav.label}>
          <a href="#work">{t.nav.projects}</a>
          <a href="#background">{t.nav.background}</a>
          <a href="#contact">{t.nav.contact}</a>
        </nav>
        <div className="nav-tools">
          <PauseButton pause={t.hero.pause} play={t.hero.resume} />
          <a href={t.other.href} lang={t.other.lang} hrefLang={t.other.lang} aria-label={t.other.label}>{t.other.short}</a>
          <a className="nav-cv" href={t.cv} target="_blank">{t.nav.cv}</a>
        </div>
      </header>

      <main>
        <section className="hero" data-scene>
          <h1><span>Yahia</span> <span>Wafi</span></h1>
          <Stage scene="hero" poster="wave" />
          <PlayButton label={t.hero.play} t={t.game} />
          <div className="intro">
            <div>
              <p className="role">{t.hero.role}</p>
              <p className="lede">{t.hero.lede}</p>
            </div>
            <ul className="facts">{t.hero.facts.map((f) => <li key={f}>{f}</li>)}</ul>
            <div className="actions">
              <a className="btn btn-ball" href="#work">{t.hero.projects}</a>
              <a className="btn btn-white" href={t.cv} download>{t.hero.cv}</a>
            </div>
          </div>
        </section>

        <div className="strip" aria-hidden="true"><div className="run">{[0, 1].map((n) => <ul key={n}>{strip.map((s) => <li key={s}>{s}</li>)}</ul>)}</div></div>

        <div className="wrap work-title" id="work"><h2>{t.work.title}</h2></div>
        <Payments t={t.zc} />
        <div className="facts-zc"><div className="wrap">
          <ul className="numbers">{t.zc.facts.map(([n, s]) => <li key={s}><strong>{n}</strong><span>{s}</span></li>)}</ul>
          <div className="zc-foot"><p>{t.zc.note}</p><Tags items={t.zc.stack} /></div>
        </div></div>

        <article className="scene planet" data-scene id="roadless">
          <Stage scene="planet" poster="rider" />
          <div className="beats">
            <div className="beat"><div className="note"><h3>{t.roadless.name}</h3><p>{t.roadless.what}</p></div></div>
            <div className="beat"><div className="note"><dl>{t.roadless.parts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div></div>
            <div className="beat"><div className="note">
              <p className="review">{t.roadless.status}</p>
              <Tags items={t.roadless.stack} />
              <p><a href={links.roadless}>{t.roadless.link}</a></p>
            </div></div>
          </div>
        </article>

        <section className="small-ones"><div className="wrap">
          <h2>{more.title}</h2>
          <Deck>
            {cards.map((c) => (
              <article className="card" key={c.name}>
                <div className="art">{c.art}</div>
                <div><h3>{c.name}</h3><p className="small">{c.meta}</p></div>
                <p><strong>{c.what}</strong> {c.text}</p>
                <Tags items={c.stack} />
                {c.url && <p className="code"><a href={c.url}>{c.link}</a></p>}
              </article>
            ))}
          </Deck>
          <p className="also"><strong>{more.also[0]}</strong> {more.also[1]}</p>
        </div></section>

        <section className="dark" id="background">
          <div className="wrap split">
            <div><h2>{t.background.title}</h2><Timeline steps={t.background.steps} /></div>
            <div className="skills">
              <h3>{t.background.skillsTitle}</h3>
              {t.background.skills.map(([k, v]) => <div key={k}><h4>{k}</h4><Tags items={v} /></div>)}
            </div>
          </div>
        </section>

      </main>

      <footer className="scene finale" data-scene>
        <Stage scene="finale" poster="coffee" />
        <div className="beats">
          <section className="beat"><div className="note"><h2>{t.off.title}</h2><p>{t.off.text}</p><p className="push">{t.off.hint}</p></div></section>
          <section className="beat" id="contact">
            <div className="note contact">
              <h2>{t.contact.title}</h2>
              <p>{t.contact.text}</p>
              <div className="actions">
                <CopyEmail copy={t.contact.copy} copied={t.contact.copied} />
                <a className="btn btn-ball" href={t.cv} download>{t.contact.cv}</a>
              </div>
              <p className="ends"><a href={`mailto:${links.email}`}>{links.email}</a><a href={links.linkedin}>LinkedIn</a><a href={links.github}>GitHub</a></p>
            </div>
          </section>
        </div>
      </footer>
    </>
  );
}
