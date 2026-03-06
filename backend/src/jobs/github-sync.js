/**
 * GitHub Sync Service
 *
 * Fetches all repos for GITHUB_USERNAME, identifies hardware-related repos,
 * parses READMEs for gate status, and upserts hardware + gate_status records.
 */

import { query } from '../db.js';
import { cacheGet, cacheSet } from '../cache.js';

const GH_API = 'https://api.github.com';
const HEADERS = () => ({
  Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'hw-dashboard/1.0',
});

// ── MCU / framework keyword detection ─────────────────────────────────────
const MCU_MAP = {
  'ESP32-C6':  ['esp32-c6','esp32c6','super mini'],
  'ESP32-S3':  ['esp32-s3','esp32s3','rak3312','xiao esp32'],
  'ESP32':     ['esp32-wroom','esp32 devkit','m5stack'],
  'RP2040':    ['rp2040','raspberry pi pico','cytron robo pico','pico w'],
  'STM32F429': ['stm32f429','disc1','f429i'],
  'STM32':     ['nucleo-f401','stm32'],
  'nRF52840':  ['nrf52840','rak4630','rak4631','zephyr'],
  'Teensy':    ['teensy'],
};

const FRAMEWORK_MAP = {
  'ESP-IDF':      ['esp-idf','idf.py'],
  'MicroPython':  ['micropython','mpremote','thonny'],
  'PicoSDK':      ['pico-sdk','picosdk','cmake -s firmware_sdk'],
  'Zephyr':       ['west build','zephyr','west init'],
  'Arduino':      ['platformio','pio run','arduino'],
  'STM32CubeIDE': ['cubeide','stm32cubeide','cubemx'],
};

const CONNECTIVITY_MAP = {
  'LoRaWAN': ['lorawan','chirpstack','otaa','lora','sx1262'],
  'WiFi':    ['wi-fi','wifi','esp_wifi','station'],
  'BLE':     ['bluetooth','ble','gatt','nus'],
  'Matter':  ['matter','esp-matter','commissioning'],
  'RS485':   ['rs485','rs-485','modbus'],
  'RFID':    ['mfrc522','rc522','rfid'],
  'USB':     ['usb serial','usbserial','usb-serial'],
};

const CATEGORY_MAP = {
  'controller': ['motor controller','motor driver','pid controller','stm32','esp32','rp2040'],
  'robot':      ['robot','pico bot','robo pico','quadcopter','drone','self-balancing'],
  'sensor':     ['sensor','modbus','rs485','imu','mpu6050','bmp280','sgp40','gnss'],
  'gateway':    ['lorawan','chirpstack','wisblock','rak','gateway'],
  'display':    ['e-ink','eink','tft','lcd','oled','display'],
  'actuator':   ['relay','motor','servo','esc','actuator'],
};

function detectField(text, map) {
  const lower = text.toLowerCase();
  const matches = [];
  for (const [key, keywords] of Object.entries(map)) {
    if (keywords.some(k => lower.includes(k))) matches.push(key);
  }
  return matches;
}

// ── Gate status parser ─────────────────────────────────────────────────────
const GATE_PATTERNS = [
  /gate\s+(\d+)[^:]*?:\s*(pass|fail)/gi,
  /gate\s+(\d+)[^|]*?\|\s*(pass(?:ed)?|fail(?:ed)?)/gi,
  /gate(\d+)[^:]*?:\s*(PASS|FAIL)/g,
  /\|\s*Gate\s+(\d+)\s*\|[^|]*\|\s*(PASS(?:ED)?|FAIL(?:ED)?)\s*\|/gi,
];

function parseGates(readme) {
  const gates = {};
  const text = readme || '';

  for (const pattern of GATE_PATTERNS) {
    let match;
    const re = new RegExp(pattern.source, pattern.flags);
    while ((match = re.exec(text)) !== null) {
      const num = parseInt(match[1]);
      const status = match[2].toLowerCase().startsWith('pass') ? 'pass' : 'fail';
      if (!gates[num] || status === 'pass') gates[num] = status;
    }
  }

  // Also look for table-style gate listings
  const tablePattern = /\|\s*(\d+)\s*\|[^|]+\|\s*(PASS|FAIL)\s*\|/gi;
  let m;
  while ((m = tablePattern.exec(text)) !== null) {
    const num = parseInt(m[1]);
    const status = m[2].toLowerCase() === 'pass' ? 'pass' : 'fail';
    if (!gates[num]) gates[num] = status;
  }

  return gates;
}

// ── Fetch helpers ──────────────────────────────────────────────────────────
async function ghFetch(path) {
  const cacheKey = `gh:${path}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  const res = await fetch(`${GH_API}${path}`, { headers: HEADERS() });
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error(`GitHub API ${res.status}: ${path}`);
  }
  const data = await res.json();
  await cacheSet(cacheKey, data, 300); // 5 min cache
  return data;
}

async function fetchReadme(owner, repo, branch = 'main') {
  const cacheKey = `gh:readme:${owner}/${repo}`;
  const cached = await cacheGet(cacheKey);
  if (cached !== null) return cached;

  for (const b of [branch, 'master']) {
    try {
      const res = await fetch(
        `https://raw.githubusercontent.com/${owner}/${repo}/${b}/README.md`,
        { headers: HEADERS() }
      );
      if (res.ok) {
        const text = await res.text();
        await cacheSet(cacheKey, text, 600);
        return text;
      }
    } catch { /* try next branch */ }
  }
  await cacheSet(cacheKey, '', 600);
  return '';
}

// ── Is hardware repo? ──────────────────────────────────────────────────────
const HW_KEYWORDS = [
  'esp32','stm32','rp2040','nrf52','rak','lorawan','modbus','rs485',
  'firmware','motor','robot','drone','rfid','sensor','chirpstack',
  'micropython','esp-idf','platformio','arduino','zephyr','matter',
  'pico','wisblock','teensy','imu','pid','relay','actuator'
];

function isHardwareRepo(repo, readme) {
  const text = (
    (repo.name || '') + ' ' +
    (repo.description || '') + ' ' +
    (readme || '').substring(0, 2000)
  ).toLowerCase();
  return HW_KEYWORDS.some(k => text.includes(k));
}

// ── Main sync function ─────────────────────────────────────────────────────
export async function syncRepos({ repos: repoList = null } = {}) {
  const username = process.env.GITHUB_USERNAME;
  console.log(`[sync] Starting GitHub sync for ${username}`);

  let repos = repoList;
  if (!repos) {
    repos = await ghFetch(`/users/${username}/repos?per_page=100&sort=updated&type=all`) || [];
  }

  let synced = 0, skipped = 0;

  for (const repo of repos) {
    try {
      const readme = await fetchReadme(username, repo.name, repo.default_branch);

      if (!isHardwareRepo(repo, readme)) {
        skipped++;
        continue;
      }

      const slug = repo.name;
      const mcu = detectField(readme + ' ' + (repo.description || ''), MCU_MAP)[0] || null;
      const framework = detectField(readme, FRAMEWORK_MAP)[0] || null;
      const connectivity = detectField(readme, CONNECTIVITY_MAP);
      const categoryMatches = detectField(readme + ' ' + (repo.description || ''), CATEGORY_MAP);
      const category = categoryMatches[0] || 'controller';

      // Upsert hardware record
      const { rows } = await query(`
        INSERT INTO hardware
          (name, slug, description, category, mcu, framework, connectivity,
           github_repo, status, updated_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW())
        ON CONFLICT (slug) DO UPDATE SET
          description  = EXCLUDED.description,
          category     = COALESCE(hardware.category, EXCLUDED.category),
          mcu          = COALESCE(hardware.mcu, EXCLUDED.mcu),
          framework    = COALESCE(hardware.framework, EXCLUDED.framework),
          connectivity = CASE WHEN array_length(hardware.connectivity,1) > 0
                         THEN hardware.connectivity ELSE EXCLUDED.connectivity END,
          github_repo  = EXCLUDED.github_repo,
          updated_at   = NOW()
        RETURNING id
      `, [
        repo.name, slug,
        repo.description || null,
        category, mcu, framework,
        connectivity.length ? connectivity : null,
        `https://github.com/${username}/${repo.name}`,
        'in-progress',
      ]);

      const hwId = rows[0].id;

      // Parse and upsert gate status
      const gates = parseGates(readme);
      for (const [num, status] of Object.entries(gates)) {
        await query(`
          INSERT INTO gate_status (hardware_id, gate_number, gate_name, status, verified_at, updated_at)
          VALUES ($1,$2,$3,$4, CASE WHEN $4='pass' THEN NOW() ELSE NULL END, NOW())
          ON CONFLICT (hardware_id, gate_number) DO UPDATE SET
            status      = EXCLUDED.status,
            verified_at = CASE WHEN EXCLUDED.status='pass' THEN NOW() ELSE gate_status.verified_at END,
            updated_at  = NOW()
        `, [hwId, parseInt(num), `Gate ${num}`, status]);
      }

      synced++;
      console.log(`[sync] ✓ ${repo.name} (${category}, mcu:${mcu}, gates:${Object.keys(gates).length})`);
    } catch (err) {
      console.error(`[sync] ✗ ${repo.name}:`, err.message);
    }
  }

  const result = { synced, skipped, ts: new Date().toISOString() };
  await query(
    `INSERT INTO sync_log (synced, skipped, completed_at) VALUES ($1,$2,NOW())`,
    [synced, skipped]
  ).catch(() => {}); // non-critical

  console.log(`[sync] Done — synced:${synced} skipped:${skipped}`);
  return result;
}

export { parseGates, detectField };
