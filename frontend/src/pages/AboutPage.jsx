import React, { useState } from 'react';
import about from '../content/about.json';
import identity from '../content/identity.json';

export default function AboutPage() {
  const { person, contact, project, portfolio = [] } = identity;
  const [selectedId, setSelectedId] = useState(contact.categories[0]?.id || 'bug');
  const selected = contact.categories.find((c) => c.id === selectedId) || contact.categories[0];

  const subject = encodeURIComponent(`[${project.slug}] ${selected.label}`);
  const body = encodeURIComponent(selected.fields.map((f) => `${f}:\n\n`).join(''));
  const mailHref = `mailto:${contact.primaryEmail}?subject=${subject}&body=${body}`;

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      <article className="card about-card" style={{ padding: '28px 28px' }}>
        <header style={{ borderBottom: '1px solid var(--border)', paddingBottom: 20, marginBottom: 24 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.45, color: 'var(--text-main)' }}>
            {`About ${project.name}`}
          </h1>
          <p style={{ marginTop: 10, maxWidth: '65ch', fontSize: 15, lineHeight: 1.65, color: 'var(--text-muted)' }}>
            {about.summary}
          </p>
        </header>

        <div className="about-sections">
          <section>
            <h2 className="about-h2">Why this API exists</h2>
            <p className="about-p">{about.problem}</p>
            <p className="about-p">{about.whyBuilt}</p>
          </section>

          <section>
            <h2 className="about-h2">Who it is for</h2>
            <ul className="about-list">
              {about.audiences.map((audience) => (
                <li key={audience}>{audience}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="about-h2">How the data is made</h2>
            <p className="about-p">{about.howMade}</p>
            <p className="about-p">
              {'Source: '}
              {project.sourceUrl ? (
                <a href={project.sourceUrl} target="_blank" rel="noopener noreferrer" className="about-link">
                  {project.sourceName}
                </a>
              ) : (
                project.sourceName
              )}
              {project.sourceLicense ? ` — ${project.sourceLicense}` : ''}
            </p>
            {Array.isArray(project.notProvided) && project.notProvided.length > 0 ? (
              <p className="about-p">{`Not provided: ${project.notProvided.join(', ')}.`}</p>
            ) : null}
          </section>

          <section>
            <h2 className="about-h2">Creator &amp; source code</h2>
            <dl className="about-dl">
              <div>
                <dt>Built by</dt>
                <dd>{person.name}</dd>
              </div>
              <div>
                <dt>Website</dt>
                <dd>
                  <a href={person.url} target="_blank" rel="noopener noreferrer" className="about-link">
                    {person.url}
                  </a>
                </dd>
              </div>
              <div>
                <dt>Source code</dt>
                <dd>
                  <a href={project.repo} target="_blank" rel="noopener noreferrer" className="about-link">
                    {project.repo}
                  </a>
                </dd>
              </div>
            </dl>
          </section>

          <section id="contact">
            <h2 className="about-h2">Contact</h2>
            <p className="about-p" style={{ marginBottom: 14 }}>
              Pick what fits your message to pre-fill an email with the fields I need to act on it.
            </p>

            <div className="contact-tabs" role="tablist" aria-label="Contact topic">
              {contact.categories.map((cat) => {
                const isSelected = cat.id === selected.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedId(cat.id)}
                    className={`btn${isSelected ? ' btn-primary' : ''}`}
                    style={{ minHeight: 44 }}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="contact-panel">
              <p style={{ fontWeight: 600, color: 'var(--text-main)' }}>{selected.label}</p>
              <p className="about-p" style={{ marginTop: 4 }}>{selected.when}</p>

              <p style={{ marginTop: 14, fontSize: 11, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                What to include
              </p>
              <ul className="about-list" style={{ marginTop: 6 }}>
                {selected.fields.map((field) => (
                  <li key={field}>{field}</li>
                ))}
              </ul>

              <div className="contact-actions">
                <a href={mailHref} className="btn btn-primary" style={{ textDecoration: 'none', minHeight: 44 }}>
                  {`Compose email — ${contact.primaryEmail}`}
                </a>
                {project.repo ? (
                  <a
                    href={`${project.repo}/issues/new`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn"
                    style={{ textDecoration: 'none', minHeight: 44 }}
                  >
                    Open GitHub issue
                  </a>
                ) : null}
              </div>

              <p style={{ marginTop: 12, fontSize: 14, color: 'var(--text-muted)' }}>
                {'Backup email if the primary address bounces: '}
                <a href={`mailto:${contact.secondaryEmail}`} className="about-link">
                  {contact.secondaryEmail}
                </a>
              </p>
            </div>
          </section>

          {portfolio.length > 0 ? (
            <section id="more-apis" aria-labelledby="more-apis-title">
              <h2 id="more-apis-title" className="about-h2">{`More free India data APIs by ${person.name}`}</h2>
              <ul className="about-list">
                {portfolio.map((p) => (
                  <li key={p.portal}>
                    <a href={p.portal} className="about-link">{p.name}</a>
                    {` — ${p.oneLiner}${p.category ? ` (${p.category})` : ''}`}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <p style={{ borderTop: '1px solid var(--border)', paddingTop: 14, fontSize: 12, color: 'var(--text-muted)' }}>
            {`Last updated: ${about.updated}`}
          </p>
        </div>
      </article>
    </div>
  );
}
