import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const INQUIRIES_FILE = path.join(DATA_DIR, 'inquiries.json');

app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Serve Three.js and its JSM addons directly from node_modules
app.use(
  '/vendor/three',
  express.static(path.join(__dirname, 'node_modules', 'three'))
);

const SHOWROOM_MODES = [
  {
    id: 'circuit',
    name: 'Nürburgring Track',
    subtitle: 'Golden-Hour High-Speed Run',
    description:
      'Live 3D cinematic driving film: watch the M4 Competition carve apexes at 245+ km/h with spinning alloy wheels, rushing curbs, and dynamic camera director cuts.',
    metrics: { power: '543 HP TwinPower', accel: '248 km/h Cruise', aero: 'M Track Mode' }
  },
  {
    id: 'autobahn',
    name: 'Midnight Autobahn',
    subtitle: 'Wet Asphalt Night Run',
    description:
      'High-speed nocturnal highway run with volumetric Angel Eyes headlight beams, wet tarmac reflections, overhead light gantries, and exhaust shift flames.',
    metrics: { power: '302 km/h Vmax', accel: 'M xDrive AWD', aero: 'Night Velocity' }
  }
];

async function readInquiries() {
  try {
    const raw = await fs.readFile(INQUIRIES_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function saveInquiry(entry) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const existing = await readInquiries();
  const updated = [entry, ...existing].slice(0, 50);
  await fs.writeFile(INQUIRIES_FILE, JSON.stringify(updated, null, 2), 'utf8');
  return updated;
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'bmw-3d-showroom',
    uptimeSeconds: Math.round(process.uptime())
  });
});

app.get('/api/scenes', (_req, res) => {
  res.json({ scenes: SHOWROOM_MODES });
});

app.get('/api/contact', async (_req, res) => {
  const inquiries = await readInquiries();
  res.json({ count: inquiries.length, inquiries });
});

app.post('/api/contact', async (req, res) => {
  const { name, email, projectType, paint, message } = req.body ?? {};

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
  }
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (!message || typeof message !== 'string' || message.trim().length < 5) {
    return res.status(400).json({ error: 'Please add preferred dates or configuration notes.' });
  }

  const entry = {
    id: Date.now().toString(36),
    name: name.trim(),
    email: email.trim(),
    projectType: typeof projectType === 'string' && projectType.trim() ? projectType.trim() : 'BMW M4 Competition Coupé',
    paint: typeof paint === 'string' && paint.trim() ? paint.trim() : 'Portimao Blue',
    message: message.trim(),
    createdAt: new Date().toISOString()
  };

  try {
    await saveInquiry(entry);
    res.status(201).json({
      ok: true,
      message: 'Test drive & build inquiry registered on Node.js server.',
      entry
    });
  } catch (err) {
    console.error('Failed to save inquiry:', err);
    res.status(500).json({ error: 'Failed to store reservation.' });
  }
});

// Serve Showroom & Exploded Parts page cleanly on /showroom as well
app.get('/showroom', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'showroom.html'));
});

// Fallback to index.html for unknown non-API routes
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`BMW 3D Showroom server running at http://localhost:${PORT}`);
});
