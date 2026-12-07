import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { attachLiveUpdateStream } from '../services/live-updates.js';

const router = Router();

router.get('/', authenticate, (_req, res) => {
  res.status(200).set({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  res.flushHeaders();
  attachLiveUpdateStream(res);
});

export default router;
