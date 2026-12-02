import React from 'react';
import { Link } from 'react-router-dom';
import identity from '../content/identity.json';

export default function Footer() {
  const { person, project } = identity;
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div>
          <p style={{ fontWeight: 600, color: 'var(--text-main)' }}>{project.name}</p>
          <p style={{ marginTop: 4, color: 'var(--text-muted)' }}>
            {'Built and maintained by '}
            <a href={person.url} target="_blank" rel="noopener noreferrer" className="about-link">
              {person.name}
            </a>
            {project.sourceName ? ` · Source: ${project.sourceName}` : ''}
          </p>
        </div>

        <nav aria-label="Footer navigation" className="footer-nav">
          <Link to="/" className="footer-link">Playground</Link>
          <Link to="/chapters" className="footer-link">Chapters</Link>
          <Link to="/docs" className="footer-link">Documentation</Link>
          <Link to="/guides" className="footer-link">Guides</Link>
          <Link to="/about" className="footer-link">About &amp; Contact</Link>
          <Link to="/status" className="footer-link">Status</Link>
          <a href={project.repo} target="_blank" rel="noopener noreferrer" className="footer-link">GitHub</a>
          <a href="/llms.txt" className="footer-link">llms.txt</a>
          <a href="/openapi.json" className="footer-link">OpenAPI</a>
        </nav>
      </div>
    </footer>
  );
}
