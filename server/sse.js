'use strict';

class SSEHub {
  constructor() {
    this.clients = new Set();
    this.heartbeatTimer = setInterval(() => this.ping(), 25000);
    if (typeof this.heartbeatTimer.unref === 'function') {
      this.heartbeatTimer.unref();
    }
  }

  addClient(req, res) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (typeof res.flushHeaders === 'function') {
      res.flushHeaders();
    }

    this.clients.add(res);

    this.writeEvent(res, 'connected', {
      status: 'connected',
      clients: this.clients.size,
      timestamp: new Date().toISOString(),
    });

    req.on('close', () => {
      this.clients.delete(res);
    });
  }

  writeEvent(res, eventName, payload) {
    try {
      res.write(`event: ${eventName}\n`);
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    } catch {
      this.clients.delete(res);
    }
  }

  broadcast(eventName, payload) {
    for (const res of this.clients) {
      this.writeEvent(res, eventName, payload);
    }
  }

  ping() {
    for (const res of this.clients) {
      try {
        res.write(': keepalive\n\n');
      } catch {
        this.clients.delete(res);
      }
    }
  }

  closeAll() {
    clearInterval(this.heartbeatTimer);
    for (const res of this.clients) {
      try {
        res.end();
      } catch {
        // ignore closed sockets
      }
    }
    this.clients.clear();
  }

  get count() {
    return this.clients.size;
  }
}

module.exports = { SSEHub };
