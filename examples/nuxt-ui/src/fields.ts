import { builtinFunctions, defineFields, f } from '@qnot/core';

const CITIES = ['Amsterdam', 'Athens', 'Barcelona', 'Berlin', 'Bucharest', 'Chisinau', 'Dublin', 'Lisbon', 'London', 'Madrid', 'Milan', 'Oslo', 'Paris', 'Prague', 'Rome', 'Vienna', 'Warsaw', 'Zurich'];

/** Pretend server search: filters the list after a short delay and honours the abort signal. */
function searchCities(query: string, signal?: AbortSignal) {
  return new Promise<{ value: string; label: string }[]>((resolve, reject) => {
    const t = setTimeout(() => {
      const q = query.trim().toLowerCase();
      resolve(CITIES.filter((c) => c.toLowerCase().includes(q)).map((c) => ({ value: c, label: c })));
    }, 250);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      reject(signal.reason);
    });
  });
}

export const fields = defineFields(
  {
    name: f.text({ placeholder: 'Jane Doe' }),
    bio: f.text({ widget: 'textarea' }),
    age: f.number({ min: 0, max: 130, integer: true }),
    score: f.number({ min: 0, max: 100, widget: 'slider' }),
    active: f.boolean(),
    plan: f.enum(['free', 'pro', 'enterprise']),
    region: f.enum([
      { value: 'eu', label: 'Europe', children: [{ value: 'eu-west', label: 'West' }, { value: 'eu-east', label: 'East' }] },
      { value: 'us', label: 'United States' },
    ]),
    tags: f.multiEnum(['vip', 'beta', 'churn-risk']),
    city: f.enum<string>([], { search: searchCities, allowCustom: true }),
    signedUp: f.date({ label: 'Signed up' }),
    quietHoursFrom: f.time({ label: 'Quiet hours from' }),
    lastSeen: f.datetime({ label: 'Last seen' }),
    address: f.struct({ street: f.text(), zip: f.text() }, { label: 'Address' }),
    orders: f.array({ total: f.number({ min: 0 }), status: f.enum(['paid', 'refunded']) }),
  },
  { functions: builtinFunctions },
);
