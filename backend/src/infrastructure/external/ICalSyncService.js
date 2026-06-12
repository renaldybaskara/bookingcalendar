const dns = require('dns').promises;
const net = require('net');
const https = require('https');
const http = require('http');
const nodeIcal = require('node-ical');

const BLOCKED_RANGES = [
  // Loopback
  /^127\./,
  /^::1$/,
  // Link-local
  /^169\.254\./,
  /^fe80:/i,
  // Private
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  // Unspecified / broadcast
  /^0\.0\.0\.0$/,
  /^255\./,
  // IPv6 private/unspecified
  /^fc00:/i,
  /^fd[0-9a-f]{2}:/i,
  /^::$/,
];

// Returns the first safe resolved IP for the hostname, or throws.
async function resolveToSafeIp(host) {
  if (net.isIP(host)) {
    if (BLOCKED_RANGES.some((re) => re.test(host))) {
      throw new Error('Feed URL resolves to a blocked address');
    }
    return host;
  }

  let addresses;
  try {
    addresses = await dns.lookup(host, { all: true });
  } catch {
    throw new Error('Feed URL hostname could not be resolved');
  }

  for (const { address } of addresses) {
    if (BLOCKED_RANGES.some((re) => re.test(address))) {
      throw new Error('Feed URL resolves to a blocked address');
    }
  }

  return addresses[0].address;
}

async function validateUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid feed URL');
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Feed URL must use http or https');
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  return { parsed, host, ip: await resolveToSafeIp(host) };
}

function fetchWithLimit({ parsed, host, ip }, maxBytes = 10 * 1024 * 1024, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const isHttps = parsed.protocol === 'https:';
    const lib = isHttps ? https : http;
    const port = parsed.port ? Number(parsed.port) : (isHttps ? 443 : 80);

    // Connect directly to the validated IP — prevents a second DNS lookup
    // (DNS rebinding). Pass the original hostname as Host header and SNI so
    // TLS certificates and virtual hosting work correctly.
    const options = {
      host: ip,
      port,
      path: (parsed.pathname || '/') + (parsed.search || ''),
      headers: { Host: host },
      ...(isHttps ? { servername: host } : {}),
    };

    const req = lib.get(options, (res) => {
      // Reject redirects — the redirect target would need independent validation
      if (res.statusCode >= 300 && res.statusCode < 400) {
        req.destroy();
        return reject(new Error('Redirects are not followed for feed URLs'));
      }
      if (res.statusCode !== 200) {
        req.destroy();
        return reject(new Error(`Feed returned HTTP ${res.statusCode}`));
      }

      const chunks = [];
      let total = 0;

      res.on('data', (chunk) => {
        total += chunk.length;
        if (total > maxBytes) {
          req.destroy();
          reject(new Error('Feed response too large'));
        } else {
          chunks.push(chunk);
        }
      });

      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      res.on('error', reject);
    });

    req.setTimeout(timeoutMs, () => {
      req.destroy();
      reject(new Error('Feed request timed out'));
    });

    req.on('error', reject);
  });
}

const toDateStr = (dt) => {
  const d = new Date(dt);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

class ICalSyncService {
  async fetchEvents(url) {
    const validated = await validateUrl(url);

    const body = await fetchWithLimit(validated);
    const raw = await nodeIcal.async.parseICS(body);

    const bookings = [];

    for (const event of Object.values(raw)) {
      if (event.type !== 'VEVENT') continue;
      if (!event.start || !event.end) continue;

      const startDate = toDateStr(event.start);
      const endDate = toDateStr(event.end);

      if (endDate <= startDate) continue;

      bookings.push({
        externalId: event.uid,
        title: event.summary || 'Airbnb Reservation',
        startDate,
        endDate,
      });
    }

    return bookings;
  }
}

module.exports = ICalSyncService;
