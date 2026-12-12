import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import hsnData from '../generated/hsn-code-finder.json';

export default function HsnFinderPage() {
  const [query, setQuery] = useState('rice');
  const [hsnResults, setHsnResults] = useState([]);
  const [sacResults, setSacResults] = useState([]);
  const [searchedQuery, setSearchedQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  async function runSearch(e) {
    e.preventDefault();
    const q = query.trim();
    if (!q) {
      setError('Enter a product or service name such as rice, laptop, or software.');
      return;
    }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError('');
    try {
      const [hsnRes, sacRes] = await Promise.all([
        fetch(`/v1/hsn/search?q=${encodeURIComponent(q)}&limit=25`, { signal: ctrl.signal }),
        fetch(`/v1/sac/search?q=${encodeURIComponent(q)}&limit=25`, { signal: ctrl.signal }),
      ]);
      const [hsnJson, sacJson] = await Promise.all([hsnRes.json(), sacRes.json()]);
      if (!hsnRes.ok || !sacRes.ok) {
        setError(hsnJson?.error?.message || sacJson?.error?.message || 'Search failed.');
        return;
      }
      setHsnResults(Array.isArray(hsnJson.data) ? hsnJson.data : []);
      setSacResults(Array.isArray(sacJson.data) ? sacJson.data : []);
      setSearchedQuery(q);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message || 'Search request failed.');
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>
          HSN code finder: search HSN and SAC codes by name
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
          Source: community dataset {hsnData.meta.source_repo} (snapshot {hsnData.meta.source_date}), indexing{' '}
          {hsnData.meta.row_counts.hsn.toLocaleString('en-IN')} HSN goods codes and {hsnData.meta.row_counts.sac} SAC
          service codes across {hsnData.meta.row_counts.chapters} chapters. GST rates are not included.
        </p>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <form onSubmit={runSearch} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. rice, laptop, software"
            aria-label="Product or service name"
            style={{ flex: '1 1 240px', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 6 }}
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Searching…' : 'Find HSN & SAC'}
          </button>
        </form>

        {error && (
          <p role="alert" style={{ color: '#b91c1c', fontSize: 13 }}>
            {error}
          </p>
        )}

        {searchedQuery && (
          <div style={{ display: 'grid', gap: 16 }}>
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>
                HSN goods matches for &ldquo;{searchedQuery}&rdquo; ({hsnResults.length})
              </h2>
              {hsnResults.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No matching HSN codes.</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left', padding: 6 }}>HSN Code</th>
                      <th style={{ textAlign: 'left', padding: 6 }}>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hsnResults.map((row) => (
                      <tr key={row.code} style={{ borderTop: '1px solid var(--border)' }}>
                        <td className="mono" style={{ padding: 6 }}>{row.code}</td>
                        <td style={{ padding: 6 }}>{row.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div>
              <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>
                SAC service matches for &ldquo;{searchedQuery}&rdquo; ({sacResults.length})
              </h2>
              {sacResults.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No matching SAC codes.</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'left', padding: 6 }}>SAC Code</th>
                      <th style={{ textAlign: 'left', padding: 6 }}>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sacResults.map((row) => (
                      <tr key={row.code} style={{ borderTop: '1px solid var(--border)' }}>
                        <td className="mono" style={{ padding: 6 }}>{row.code}</td>
                        <td style={{ padding: 6 }}>{row.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
          HSN tariff chapters ({hsnData.chapters.length})
        </h2>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: 6 }}>Chapter</th>
              <th style={{ textAlign: 'left', padding: 6 }}>Heading</th>
              <th style={{ textAlign: 'left', padding: 6 }}>Codes</th>
            </tr>
          </thead>
          <tbody>
            {hsnData.chapters.map((c) => (
              <tr key={c.chapter} style={{ borderTop: '1px solid var(--border)' }}>
                <td className="mono" style={{ padding: 6 }}>{c.chapter}</td>
                <td style={{ padding: 6 }}>{c.name}</td>
                <td className="mono" style={{ padding: 6 }}>{c.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700 }}>Use this as an API</h2>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Call the keyless search endpoints directly over JSON. GST rates are not included.
        </p>
        <pre className="mono" style={{ fontSize: 12, overflowX: 'auto' }}>
          <code>{`curl -s "https://gst-hsn-sac-api.vercel.app/v1/hsn/search?q=rice"`}</code>
        </pre>
        <p style={{ fontSize: 13 }}>
          <Link to="/docs">Read /v1 documentation</Link>
        </p>
      </div>
    </div>
  );
}
