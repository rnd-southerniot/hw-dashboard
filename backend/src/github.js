const axios = require('axios');
const crypto = require('crypto');
const db = require('./db');
const cache = require('./cache');
const logger = require('./logger');

const GITHUB_API = 'https://api.github.com';
const ORG = process.env.GITHUB_USERNAME || 'rnd-southerniot';

const gh = axios.create({
  baseURL: GITHUB_API,
  headers: {
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  },
  timeout: 10000,
});

// ─── Gate parser ──────────────────────────────────────────────────────────────
const GATE_PATTERN = /gate\s+(\d+)[\s\S]{0,80}?(pass|fail)/gi;

const MCU_KEYWORDS = {
  'ESP32-C6':  ['esp32-c6', 'esp32c6'],
  'ESP32-S3':  ['esp32-s3', 'esp32s3', 'rak3312'],
  'ESP32':     ['esp32-wroom', 'esp32-devkit'],
  'RP2040':    ['rp2040', 'raspberry pi pico', 'cytron'],
  'STM32F429': ['stm32f429', 'stm32f4disc', 'discovery', 'disco'],
  'STM32F401': ['nucleo-f401', 'nucleo_f401'],
  'nRF52840':  ['nrf52840', 'rak4631', 'rak4630', 'zephyr'],
  'Teensy':    ['teensy'],
};

const FRAMEWORK_KEYWORDS = {
  'ESP-IDF':      ['esp-idf', 'espidf', 'idf_component'],
  'Arduino':      ['arduino', '#include <arduino'],
  'MicroPython':  ['micropython', 'import uasyncio', 'from machine'],
  'Zephyr':       ['zephyr', 'zephyrproject', 'prj.conf'],
  'PicoSDK':      ['pico_sdk', 'pico sdk', 'pico_add_extra_outputs'],
  'PlatformIO':   ['platformio', 'platform.ini', 'pio'],
  'STM32CubeIDE': ['stm32cubeide', 'stm32cube'],
};

const CONNECTIVITY_KEYWORDS = {
  'LoRaWAN':  ['lorawan', 'chirpstack', 'lora', 'sx1262', 'otaa', 'abp'],
  'WiFi':     ['wifi', 'wi-fi', 'esp_wifi', 'wlan'],
  'BLE':      ['ble', 'bluetooth', 'nus', 'nimble'],
  'RS485':    ['rs-485', 'rs485', 'modbus', 'rtu'],
  'Matter':   ['matter', 'esp-matter'],
  'MQTT':     ['mqtt'],
  'USB':      ['usb serial', 'cdc', 'uart over usb'],
};

function detectFromText(text, keywordMap) {
  const lower = text.toLowerCase();
  return Object.entries(keywordMap)
    .filter(([, words]) => words.some(w => lower.includes(w)))
    .map(([label]) => label);
}

function parseGates(readme) {
  const gates = [];
  let match;
  const re = new RegExp(GATE_PATTERN.source, 'gi');
  while ((match = re.exec(readme)) !== null) {
    gates.push({
      gate_number: parseInt(match[1]),
      status: match[2].toLowerCase() === 'pass' ? 'pass' : 'fail',
    });
  }
  return gates;
}

// ─── Sync single repo ─────────────────────────────────────────────────────────
async function syncRepo(repo) {
  const slug = repo.name.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  let readme = '';

  try {
    const { data } = await gh.get(`/repos/${ORG}/${repo.name}/readme`);
    readme = Buffer.from(data.content, 'base64').toString('utf8');
  } catch (e) {
    logger.warn(`No README for ${repo.name}`);
  }

  const mcus = detectFromText(readme + ' ' + (repo.description || ''), MCU_KEYWORDS);
  const frameworks = detectFromText(readme, FRAMEWORK_KEYWORDS);
  const connectivity = detectFromText(readme, CONNECTIVITY_KEYWORDS);

  const gates = parseGates(readme);
  const gatePass = gates.filter(g => g.status === 'pass').length;
  const gateTotal = gates.length;

  // Topics from GitHub = tags
  const tags = repo.topics || [];
  if (mcus.length) tags.push(...mcus.map(m => m.toLowerCase()));

  // Upsert hardware record
  const res = await db.query(
    `INSERT INTO hardware
       (name, slug, description, category, mcu, framework, connectivity,
        status, github_repo, tags, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW())
     ON CONFLICT (slug) DO UPDATE SET
       description   = EXCLUDED.description,
       mcu           = COALESCE(EXCLUDED.mcu, hardware.mcu),
       framework     = COALESCE(EXCLUDED.framework, hardware.framework),
       connectivity  = COALESCE(EXCLUDED.connectivity, hardware.connectivity),
       github_repo   = EXCLUDED.github_repo,
       tags          = EXCLUDED.tags,
       updated_at    = NOW()
     RETURNING id`,
    [
      repo.name,
      slug,
      repo.description || '',
      inferCategory(readme, repo.name),
      mcus[0] || null,
      frameworks[0] || null,
      connectivity,
      'in-progress',
      `https://github.com/${ORG}/${repo.name}`,
      [...new Set(tags)],
    ]
  );

  const hardwareId = res.rows[0].id;

  // Upsert gate status rows
  for (const gate of gates) {
    await db.query(
      `INSERT INTO gate_status (hardware_id, gate_number, gate_name, status, verified_at)
       VALUES ($1,$2,$3,$4,NOW())
       ON CONFLICT (hardware_id, gate_number) DO UPDATE SET
         status      = EXCLUDED.status,
         verified_at = NOW()`,
      [hardwareId, gate.gate_number, `Gate ${gate.gate_number}`, gate.status]
    );
  }

  logger.info(`Synced ${repo.name}: ${gatePass}/${gateTotal} gates, MCU=${mcus[0]}`);
  return { slug, gatePass, gateTotal };
}

function inferCategory(readme, name) {
  const lower = (readme + ' ' + name).toLowerCase();
  if (lower.includes('robot') || lower.includes('pico-bot') || lower.includes('drone')) return 'robot';
  if (lower.includes('lorawan') || lower.includes('wisblock') || lower.includes('rak46')) return 'gateway-node';
  if (lower.includes('sensor') || lower.includes('temperature') || lower.includes('humidity')) return 'sensor';
  if (lower.includes('display') || lower.includes('tft') || lower.includes('e-ink')) return 'display';
  if (lower.includes('motor') || lower.includes('relay') || lower.includes('actuator')) return 'actuator';
  return 'controller';
}

// ─── Full org sync ────────────────────────────────────────────────────────────
async function syncAllRepos() {
  logger.info('GitHub sync started');
  const results = { synced: 0, errors: 0, repos: [] };

  let page = 1;
  let repos = [];

  while (true) {
    const { data } = await gh.get(`/orgs/${ORG}/repos`, {
      params: { per_page: 100, page, type: 'all' },
    });
    if (!data.length) break;
    repos = repos.concat(data);
    page++;
    if (data.length < 100) break;
  }

  // Also include user repos (for accounts not using org endpoint)
  if (!repos.length) {
    const { data } = await gh.get(`/user/repos`, {
      params: { per_page: 100, type: 'all' },
    });
    repos = data.filter(r => r.owner.login === ORG);
  }

  for (const repo of repos) {
    try {
      const r = await syncRepo(repo);
      results.synced++;
      results.repos.push(r);
    } catch (err) {
      results.errors++;
      logger.error(`Sync failed: ${repo.name}`, { error: err.message });
    }
  }

  // Update sync timestamp
  await cache.set('github:last_sync', { timestamp: new Date().toISOString(), results }, 86400);
  logger.info('GitHub sync complete', results);
  return results;
}

// ─── Webhook signature validation ─────────────────────────────────────────────
function validateWebhookSignature(rawBody, signature) {
  if (!signature) return false;
  const expected = 'sha256=' + crypto
    .createHmac('sha256', process.env.GITHUB_WEBHOOK_SECRET || '')
    .update(rawBody)
    .digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

module.exports = { syncAllRepos, syncRepo, validateWebhookSignature };
