const express = require('express');
const router = express.Router();
const axios = require('axios');
const cache = require('../cache');
const logger = require('../logger');

const CS_BASE = `http://${process.env.CHIRPSTACK_GRPC_ADDR || 'localhost:8080'}`;
const TOKEN = process.env.CHIRPSTACK_TOKEN;
const TTL = parseInt(process.env.CACHE_TTL_DEVICES) || 30;

const csApi = axios.create({
  baseURL: CS_BASE,
  headers: { 'Grpc-Metadata-Authorization': `Bearer ${TOKEN}` },
  timeout: 8000,
});

// GET /api/chirpstack/devices
router.get('/devices', async (req, res, next) => {
  try {
    const cacheKey = 'cs:devices';
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(cached);

    const { data } = await csApi.get('/api/devices', {
      params: { limit: 200, applicationId: req.query.applicationId },
    });

    await cache.set(cacheKey, data, TTL);
    res.json(data);
  } catch (err) {
    logger.warn('ChirpStack API error', { error: err.message });
    // Return empty rather than crashing dashboard
    res.json({ result: [], totalCount: 0 });
  }
});

// GET /api/chirpstack/devices/:deveui
router.get('/devices/:deveui', async (req, res, next) => {
  try {
    const cacheKey = `cs:device:${req.params.deveui}`;
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(cached);

    const [device, metrics] = await Promise.all([
      csApi.get(`/api/devices/${req.params.deveui}`),
      csApi.get(`/api/devices/${req.params.deveui}/metrics`, {
        params: { start: new Date(Date.now() - 3600000).toISOString(), end: new Date().toISOString() },
      }).catch(() => ({ data: {} })),
    ]);

    const result = { ...device.data, metrics: metrics.data };
    await cache.set(cacheKey, result, TTL);
    res.json(result);
  } catch (err) {
    logger.warn('ChirpStack device fetch error', { error: err.message, deveui: req.params.deveui });
    res.status(503).json({ error: 'ChirpStack unavailable' });
  }
});

module.exports = router;
