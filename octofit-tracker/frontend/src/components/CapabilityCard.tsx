import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type ApiItem = Record<string, unknown>;
type Props = {
  title: string;
  description: string;
  endpoint: string;
  collection: string;
  emptyMessage: string;
  load?: () => Promise<unknown>;
};

function isRecord(value: unknown): value is ApiItem {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function displayValue(value: unknown) {
  if (Array.isArray(value)) return value.map(String).join(', ');
  if (value !== null && typeof value === 'object') return JSON.stringify(value) ?? '';
  return String(value);
}

export function CapabilityCard({ title, description, endpoint, collection, emptyMessage, load }: Props) {
  const [items, setItems] = useState<ApiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setItems([]);

    (load ? load() : getJson<unknown>(endpoint))
      .then((response) => {
        if (!isRecord(response)) throw new Error('Unexpected API response');
        const records = response[collection];
        if (!Array.isArray(records) || !records.every(isRecord)) throw new Error('Unexpected API response');
        if (active) setItems(records);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Unknown error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [collection, endpoint, load]);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {loading && <p role="status">Loading {title.toLowerCase()}...</p>}
        {!loading && error && <p role="alert">Unable to load {title.toLowerCase()}: {error}</p>}
        {!loading && !error && items.length === 0 && <p>{emptyMessage}</p>}
        {!loading && !error && items.length > 0 && (
          <ul className="list-unstyled mb-0">
            {items.map((item, index) => (
              <li key={String(item._id ?? index)} className="mb-2">
                {Object.entries(item)
                  .filter(([field]) => field !== '_id' && field !== '__v')
                  .map(([field, value]) => (
                    <span key={field} className="me-2">
                      <strong>{field}:</strong> {displayValue(value)}
                    </span>
                  ))}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
