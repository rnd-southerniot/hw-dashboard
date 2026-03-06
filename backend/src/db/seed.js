/**
 * Seed script — pre-populates hardware inventory from known repos.
 * Usage: node src/db/seed.js
 * Safe to re-run (uses ON CONFLICT DO NOTHING).
 */
import 'dotenv/config';
import { pool } from '../db.js';

const hardware = [
  // Controllers
  { name: 'WiFi Wall Switch', slug: 'wifi-switch', category: 'actuator', mcu: 'ESP32-C6', framework: 'ESP-IDF', connectivity: ['WiFi','BLE','Matter'], status: 'tested', github_repo: 'https://github.com/rnd-southerniot/wifi-switch', description: 'Matter-capable Wi-Fi wall switch. ESP32-C6 Super Mini, SSR/mechanical relay, GPIO18.' },
  { name: 'Dual Motor Controller', slug: 'dual-motor-controller', category: 'controller', mcu: 'STM32F429', framework: 'STM32CubeIDE', connectivity: ['USB'], status: 'tested', github_repo: 'https://github.com/rnd-southerniot/dual-motor-controller', description: 'Dual DC motor speed/position/sync controller. STM32F429I-DISC1, LSM303D, 3-loop cascade balance.' },
  { name: 'Speed-Position Controller', slug: 'speed-position-controller', category: 'controller', mcu: 'STM32F429', framework: 'STM32CubeIDE', connectivity: ['USB'], status: 'tested', github_repo: 'https://github.com/rnd-southerniot/speed-position-controller', description: 'Precision DC motor speed/position control. STM32F429I-DISC1, GB37Y3530 700CPR, web dashboard, WebSocket.' },
  { name: 'DC 12V Motor Controller', slug: 'dc-12v-motor-controller', category: 'controller', mcu: 'RP2040', framework: 'Arduino', connectivity: ['USB','WiFi'], status: 'tested', github_repo: 'https://github.com/rnd-southerniot/dc-12v-motor-controller', description: 'MG513P30 12V PID controller. RP2040/ESP32, PlatformIO, web GUI, position mode.' },
  { name: 'DC Motor Controller (XIAO)', slug: 'dc-motor-controller', category: 'controller', mcu: 'ESP32-S3', framework: 'Arduino', connectivity: ['USB'], status: 'in-progress', github_repo: 'https://github.com/rnd-southerniot/dc-motor-controller', description: 'Early-stage DC motor controller ported to XIAO ESP32-S3.' },
  { name: 'STM32 Discovery Dev Board', slug: 'st-discovery', category: 'controller', mcu: 'STM32F429', framework: 'STM32CubeIDE', connectivity: ['USB'], status: 'tested', github_repo: 'https://github.com/rnd-southerniot/st-discovery', description: 'STM32F429I-DISC1 / NUCLEO-F401RE dev notes, gyro LCD plot, dashboard menu, self-balancing scaffold.' },
  { name: 'Firmware Builder (ESP-IDF Multi)', slug: 'firmware-builder', category: 'controller', mcu: 'ESP32-S3', framework: 'ESP-IDF', connectivity: ['RS485','WiFi'], status: 'tested', github_repo: 'https://github.com/rnd-southerniot/firmware-builder', description: 'Multi-project ESP-IDF: RS485 master/slave, MFM384 voltage, RAK3172 UART, ILI9341 touch.' },
  { name: 'RMG RFID Station', slug: 'rmg-rfid-station-fw', category: 'controller', mcu: 'ESP32', framework: 'Arduino', connectivity: ['RFID'], status: 'tested', github_repo: 'https://github.com/rnd-southerniot/rmg-rfid-station-fw', description: 'ESP32 RFID garment tracking. MFRC522 + ILI9341 TFT + FT6336G touch. RMG factory use.' },

  // WisBlock / LoRaWAN Nodes
  { name: 'RAK3312 RS485→LoRaWAN (Wind/Energy)', slug: 'rak3312-rs485-plan', category: 'gateway', mcu: 'RAK3312', framework: 'ESP-IDF', connectivity: ['LoRaWAN','RS485'], status: 'tested', github_repo: 'https://github.com/rnd-southerniot/rak3312-rs485-plan', description: 'Production RS485 Modbus RTU → LoRaWAN AS923-1. RAK3312+RAK4631. RS-FSJT wind + MFM384 energy. Gates 1–8 PASS.', fuota_ready: true },
  { name: 'RS485 Dual-Board LoRaWAN', slug: 'rs485-rak4630-5280', category: 'gateway', mcu: 'RAK3312', framework: 'ESP-IDF', connectivity: ['LoRaWAN','RS485'], status: 'tested', github_repo: 'https://github.com/rnd-southerniot/rs485-rak4630-5280', description: 'Dual-board WisBlock: RAK3312 (ESP-IDF) + RAK4631 (Arduino). Modbus RTU master/slave, LoRaWAN OTAA.', fuota_ready: true },
  { name: 'WisBlock GNSS TFT Node', slug: '3312-14014-12501', category: 'sensor', mcu: 'RAK3312', framework: 'ESP-IDF', connectivity: ['LoRaWAN'], status: 'in-progress', github_repo: 'https://github.com/rnd-southerniot/3312-14014-12501', description: 'RAK3312 + RAK14014 ST7789 TFT + RAK12501 GNSS (L76K). LoRaWAN AS923-1, Bangladesh.' },
  { name: 'RAK4630 E-Ink Node', slug: 'rak4630-e-ink', category: 'sensor', mcu: 'RAK3312', framework: 'ESP-IDF', connectivity: ['LoRaWAN'], status: 'in-progress', github_repo: 'https://github.com/rnd-southerniot/rak4630-e-ink', description: 'RAK3312 + RAK14000 SSD1680 E-Ink + SGP40 VOC + BMP280. 5-min cadence, threshold refresh.' },
  { name: 'RAK4630 E-Ink (Claude variant)', slug: 'rak4630-e-ink-claude', category: 'sensor', mcu: 'RAK3312', framework: 'ESP-IDF', connectivity: ['LoRaWAN'], status: 'in-progress', github_repo: 'https://github.com/rnd-southerniot/rak4630-e-ink-claude', description: 'Same as rak4630-e-ink with multi-agent CTO template.' },
  { name: 'WisBlock GNSS UI Platform (Zephyr)', slug: 'southerniot-wisblock-gnss-ui-platform', category: 'sensor', mcu: 'nRF52840', framework: 'Zephyr', connectivity: ['LoRaWAN','BLE'], status: 'in-progress', github_repo: 'https://github.com/rnd-southerniot/southerniot-wisblock-gnss-ui-platform', description: 'RAK4630 nRF52840 + Zephyr + LVGL. RAK14014 TFT + RAK12501 GNSS. Simulation mode available.' },

  // Robotics
  { name: 'SIOT Pico Bot v1', slug: 'siot-pico-bot', category: 'robot', mcu: 'RP2040', framework: 'MicroPython', connectivity: ['WiFi'], status: 'tested', github_repo: 'https://github.com/rnd-southerniot/siot-pico-bot', description: 'STEM 2WD robot. Cytron Robo Pico, MPU6050, Hall encoders (IRQ), PID speed/heading, WiFi telemetry.' },
  { name: 'SIOT Pico Bot v2', slug: 'siot-pico-bot-2', category: 'robot', mcu: 'RP2040', framework: 'MicroPython', connectivity: ['WiFi'], status: 'tested', github_repo: 'https://github.com/rnd-southerniot/siot-pico-bot-2', description: 'Improved v2: PIO encoders, async uasyncio, Microdot HTTP server, watchdog, sandbox exec. Gates 0–9 PASS.' },
  { name: 'Auro Classic (XRP Robot Car)', slug: 'auro-classic', category: 'robot', mcu: 'RP2040', framework: 'MicroPython', connectivity: ['USB'], status: 'tested', github_repo: 'https://github.com/rnd-southerniot/auro-classic', description: 'XRP-style STEM robot car. RP2040, MicroPython + PicoSDK, PIO encoder, NDJSON protocol. Gates P1-0, P1-1 PASS.' },
  { name: 'Robo Pico 2026', slug: 'robo-pico-2026', category: 'robot', mcu: 'RP2040', framework: 'MicroPython', connectivity: ['WiFi','BLE'], status: 'in-progress', github_repo: 'https://github.com/rnd-southerniot/robo-pico-2026', description: 'Robot scaffold with WiFi/TCP + BLE (NUS), host PID, web telemetry, iPad SwiftUI control app.' },
  { name: 'Manual Quadcopter Drone Lab', slug: 'manual-quadcopter-drone-lab', category: 'drone', mcu: 'Teensy', framework: 'Arduino', connectivity: ['USB'], status: 'in-progress', github_repo: 'https://github.com/rnd-southerniot/manual-quadcopter-drone-lab', description: 'Quadcopter build + rate mode flight controller. Teensy, Arduino. Peripheral tests, PID sim, safety checklist.' },

  // Sensors (standalone)
  { name: 'Selec MFM384 Energy Meter', slug: 'sensor-mfm384', category: 'sensor', mcu: null, framework: null, connectivity: ['RS485'], status: 'tested', description: 'Modbus RTU energy meter. Measures V, I, kW, PF. Used with RAK3312/RAK4631 nodes.' },
  { name: 'RS-FSJT Wind Speed Sensor', slug: 'sensor-rs-fsjt', category: 'sensor', mcu: null, framework: null, connectivity: ['RS485'], status: 'tested', description: 'RS485 Modbus RTU wind speed sensor. Unit 1, baud 4800. Verified with RAK3312 Gate 8.' },
  { name: 'MPU6050 IMU', slug: 'sensor-mpu6050', category: 'sensor', mcu: null, framework: null, connectivity: ['USB'], status: 'tested', description: '6-DOF IMU (I2C 0x68). Used in SIOT Pico Bot v1/v2 and STM32 projects.' },
  { name: 'SGP40 VOC Sensor (RAK12047)', slug: 'sensor-sgp40', category: 'sensor', mcu: null, framework: null, connectivity: ['USB'], status: 'tested', description: 'VOC index sensor. I2C. Used in rak4630-e-ink node.' },
  { name: 'RAK12501 GNSS Module (L76K)', slug: 'sensor-rak12501', category: 'sensor', mcu: null, framework: null, connectivity: ['USB'], status: 'in-progress', description: 'Quectel L76K GNSS. UART. Used in 3312-14014-12501 and GNSS UI platform.' },
  { name: 'MFRC522 RFID Reader', slug: 'sensor-mfrc522', category: 'sensor', mcu: null, framework: null, connectivity: ['RFID'], status: 'tested', description: 'SPI RFID reader. Used in rmg-rfid-station-fw for garment tracking.' },
  { name: 'RAK7266 LoRaWAN Gateway', slug: 'gateway-rak7266', category: 'gateway', mcu: null, framework: null, connectivity: ['LoRaWAN'], status: 'tested', description: 'RAK7266 UDP packet forwarder. AS923-1, Bangladesh. Feeds ChirpStack v4.' },
];

const gates = {
  'rak3312-rs485-plan': [
    { n:1, name:'Heartbeat + LED',        status:'pass' },
    { n:2, name:'RS485 Linkcheck',         status:'pass' },
    { n:3, name:'Register Reads',          status:'pass' },
    { n:4, name:'Payload Encode',          status:'pass' },
    { n:5, name:'OTAA Join + Uplink',      status:'pass' },
    { n:6, name:'Reliability/Buffering',   status:'pass' },
    { n:7, name:'FUOTA Scaffold',          status:'pass' },
    { n:8, name:'Live RS485 + Publish',    status:'pass' },
  ],
  'rs485-rak4630-5280': [
    { n:1, name:'Heartbeat',               status:'pass' },
    { n:2, name:'RS485 Linkcheck',         status:'pass' },
    { n:3, name:'Register Reads',          status:'pass' },
    { n:4, name:'Payload Encode',          status:'pass' },
    { n:5, name:'OTAA Join + Uplink',      status:'pass' },
    { n:6, name:'Reliability/Buffering',   status:'pass' },
    { n:7, name:'FUOTA Scaffold',          status:'pass' },
  ],
  'speed-position-controller': [
    { n:0, name:'Environment',             status:'pass' },
    { n:1, name:'Board PING/PONG',         status:'pass' },
    { n:2, name:'Motor PWM',               status:'pass' },
    { n:3, name:'Encoder',                 status:'pass' },
    { n:4, name:'Open-Loop Step',          status:'pass' },
    { n:5, name:'Speed PI',                status:'pass' },
    { n:6, name:'Position PD',             status:'pass' },
    { n:7, name:'Auto-Tune',               status:'pass' },
    { n:8, name:'Dashboard/WebSocket',     status:'pass' },
    { n:9, name:'Integration',             status:'pass' },
  ],
  'siot-pico-bot-2': [
    { n:0, name:'Environment Setup',       status:'pass' },
    { n:1, name:'Board Alive',             status:'pass' },
    { n:2, name:'Onboard Peripherals',     status:'pass' },
    { n:3, name:'Motor Driver',            status:'pass' },
    { n:4, name:'Encoder Feedback (PIO)',  status:'pass' },
    { n:5, name:'IMU MPU6050',             status:'pass' },
    { n:6, name:'PID Speed Control',       status:'pass' },
    { n:7, name:'Heading Control',         status:'pass' },
    { n:8, name:'WiFi Telemetry',          status:'pending' },
    { n:9, name:'Autonomous Mission',      status:'pass' },
  ],
  'siot-pico-bot': [
    { n:0, name:'Environment Setup',       status:'pass' },
    { n:1, name:'Board Alive',             status:'pass' },
    { n:2, name:'Onboard Peripherals',     status:'pass' },
    { n:3, name:'Motor Driver',            status:'pass' },
    { n:4, name:'Encoder Feedback',        status:'pass' },
    { n:5, name:'IMU MPU6050',             status:'pass' },
    { n:6, name:'PID Speed Control',       status:'pass' },
    { n:7, name:'Heading Control',         status:'pass' },
  ],
  '3312-14014-12501': [
    { n:1, name:'Heartbeat LED',           status:'pass' },
    { n:2, name:'Display Smoke (TFT)',     status:'pass' },
    { n:'2.1', name:'Touch Smoke FT6336U', status:'pass' },
    { n:3, name:'GNSS UART Smoke',         status:'pass' },
    { n:4, name:'GNSS Fix',               status:'pass' },
  ],
  'rak4630-e-ink': [
    { n:1, name:'Heartbeat LED',           status:'pass' },
    { n:2, name:'Display Smoke (E-Ink)',   status:'pass' },
    { n:'2.1', name:'I2C Smoke',           status:'pass' },
  ],
  'auro-classic': [
    { n:'P1-0', name:'MicroPython Deploy + Ping', status:'pass' },
    { n:'P1-1', name:'IRQ Encoder Counting',      status:'pass' },
  ],
};

async function seed() {
  const client = await pool.connect();
  try {
    console.log('[seed] Inserting hardware...');
    for (const hw of hardware) {
      const { rows } = await client.query(`
        INSERT INTO hardware
          (name, slug, description, category, mcu, framework, connectivity,
           status, github_repo, fuota_ready)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        ON CONFLICT (slug) DO NOTHING
        RETURNING id, slug
      `, [
        hw.name, hw.slug, hw.description || null, hw.category,
        hw.mcu || null, hw.framework || null,
        hw.connectivity || null,
        hw.status || 'in-progress',
        hw.github_repo || null,
        hw.fuota_ready || false,
      ]);

      if (rows[0]) {
        const hwId = rows[0].id;
        const gateList = gates[hw.slug];
        if (gateList) {
          for (const g of gateList) {
            await client.query(`
              INSERT INTO gate_status (hardware_id, gate_number, gate_name, status, verified_at)
              VALUES ($1,$2,$3,$4, CASE WHEN $4='pass' THEN NOW() ELSE NULL END)
              ON CONFLICT (hardware_id, gate_number) DO NOTHING
            `, [hwId, String(g.n), g.name, g.status]);
          }
        }
        console.log(`[seed] ✓ ${hw.slug}`);
      } else {
        console.log(`[seed] - ${hw.slug} (already exists)`);
      }
    }
    console.log('[seed] Done.');
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(err => { console.error(err); process.exit(1); });
