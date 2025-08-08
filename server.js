import express from 'express';
import morgan from 'morgan';
import { Ollama } from 'ollama';

// === CONFIG FISSA (senza dotenv) ===
const UPSTREAM_URL = 'https://ollama.com';
const BEARER = 'your token here'; // se non serve, lasciare vuoto
const PORT = 11434;

// client ollama verso l'upstream reale
const client = new Ollama({
  host: UPSTREAM_URL,
  headers: { Authorization: `Bearer ${BEARER}` },
});

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(morgan('dev'));

// ---- util NDJSON
function startNDJSON(res) {
  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('Transfer-Encoding', 'chunked');
}
const writeND = (res, obj) => res.write(JSON.stringify(obj) + '\n');

// ---- util SSE (per /v1 streaming)
function startSSE(res) {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
}
const sse = (res, obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`);

// =======================
//   ROUTE OLLAMA /api/*
// =======================

app.post('/api/generate', async (req, res) => {
  try {
    const { stream = true, ...rest } = req.body ?? {};
    if (stream) {
      startNDJSON(res);
      const iter = await client.generate({ ...rest, stream: true });
      for await (const part of iter) writeND(res, part);
      res.end();
    } else {
      const out = await client.generate({ ...rest, stream: false });
      res.json(out);
    }
  } catch (e) {
    res.status(502).json({ error: e.message || 'upstream error' });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const { stream = true, ...rest } = req.body ?? {};
    if (stream) {
      startNDJSON(res);
      const iter = await client.chat({ ...rest, stream: true });
      for await (const part of iter) writeND(res, part);
      res.end();
    } else {
      const out = await client.chat({ ...rest, stream: false });
      res.json(out);
    }
  } catch (e) {
    res.status(502).json({ error: e.message || 'upstream error' });
  }
});

app.post('/api/embed', async (req, res) => {
  try {
    const out = await client.embed(req.body || {});
    res.json(out);
  } catch (e) {
    res.status(502).json({ error: e.message || 'upstream error' });
  }
});

app.post('/api/embeddings', async (req, res) => {
  try {
    const { model, prompt, ...rest } = req.body || {};
    const out = await client.embed({ model, input: prompt, ...rest });
    res.json({ embedding: out.embeddings?.[0] ?? out.embedding ?? [] });
  } catch (e) {
    res.status(502).json({ error: e.message || 'upstream error' });
  }
});

app.post('/api/create', async (req, res) => {
  try {
    const { stream = true, ...rest } = req.body || {};
    if (stream) {
      startNDJSON(res);
      const iter = await client.create({ ...rest, stream: true });
      for await (const part of iter) writeND(res, part);
      res.end();
    } else {
      const iter = await client.create({ ...rest, stream: true });
      let last;
      for await (const p of iter) last = p;
      res.json(last ?? { status: 'unknown' });
    }
  } catch (e) {
    res.status(502).json({ error: e.message || 'upstream error' });
  }
});

app.post('/api/pull', async (req, res) => {
  try {
    const { stream = true, ...rest } = req.body || {};
    if (stream) {
      startNDJSON(res);
      const iter = await client.pull({ ...rest, stream: true });
      for await (const part of iter) writeND(res, part);
      res.end();
    } else {
      const iter = await client.pull({ ...rest, stream: true });
      let last;
      for await (const p of iter) last = p;
      res.json(last ?? { status: 'unknown' });
    }
  } catch (e) {
    res.status(502).json({ error: e.message || 'upstream error' });
  }
});

app.post('/api/push', async (req, res) => {
  try {
    const { stream = true, ...rest } = req.body || {};
    if (stream) {
      startNDJSON(res);
      const iter = await client.push({ ...rest, stream: true });
      for await (const part of iter) writeND(res, part);
      res.end();
    } else {
      const iter = await client.push({ ...rest, stream: true });
      let last;
      for await (const p of iter) last = p;
      res.json(last ?? { status: 'unknown' });
    }
  } catch (e) {
    res.status(502).json({ error: e.message || 'upstream error' });
  }
});

app.get('/api/tags', async (_req, res) => {
  try {
    const out = await client.list();
    res.json(out);
  } catch (e) {
    res.status(502).json({ error: e.message || 'upstream error' });
  }
});

app.post('/api/show', async (req, res) => {
  try {
    const out = await client.show(req.body || {});
    res.json(out);
  } catch (e) {
    res.status(502).json({ error: e.message || 'upstream error' });
  }
});

app.post('/api/copy', async (req, res) => {
  try {
    const out = await client.copy(req.body || {});
    res.json(out);
  } catch (e) {
    res.status(502).json({ error: e.message || 'upstream error' });
  }
});

app.delete('/api/delete', async (req, res) => {
  try {
    const out = await client.delete(req.body || {});
    res.json(out);
  } catch (e) {
    res.status(502).json({ error: e.message || 'upstream error' });
  }
});

app.get('/api/ps', async (_req, res) => {
  try {
    const out = await client.ps();
    res.json(out);
  } catch (e) {
    res.status(502).json({ error: e.message || 'upstream error' });
  }
});

// ---- blobs passthrough (HEAD/POST) ----
app.head('/api/blobs/:digest', async (req, res) => {
  const url = `${UPSTREAM_URL}${req.originalUrl}`;
  const up = await fetch(url, { method: 'HEAD', headers: { Authorization: `Bearer ${BEARER}` } });
  res.status(up.status);
  up.headers.forEach((v, k) => res.setHeader(k, v));
  res.end();
});

app.post('/api/blobs/:digest', async (req, res) => {
  const url = `${UPSTREAM_URL}${req.originalUrl}`;
  const up = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${BEARER}`,
      'content-type': req.headers['content-type'] || 'application/octet-stream'
    },
    body: req
  });
  res.status(up.status);
  up.headers.forEach((v, k) => res.setHeader(k, v));
  up.body.pipe(res);
});

// ==============================
//   ROUTE OPENAI-COMPAT /v1/*
// ==============================

// /v1/chat/completions -> ollama.chat

app.post('/v1/chat/completions', async (req, res) => {
    console.log('POST /v1/chat/completions', req.body);
  try {
    const {
      model, messages = [], stream = false,
      temperature, top_p, max_tokens, tools, tool_choice
    } = req.body || {};

    const options = {};
    if (temperature !== undefined) options.temperature = temperature;
    if (top_p !== undefined) options.top_p = top_p;
    if (max_tokens !== undefined) options.num_predict = max_tokens;

    if (stream) {
      startSSE(res);
      const it = await client.chat({ model, messages, stream: true, options, tools, tool_choice });
      for await (const part of it) {
        const delta = part.message?.content ?? '';
        const finish = part.done ? (part.done_reason || 'stop') : null;
        sse(res, {
          id: part.id ?? undefined,
          object: 'chat.completion.chunk',
          created: Math.floor(Date.now()/1000),
          model,
          choices: [{
            index: 0,
            delta: delta ? { role: 'assistant', content: delta } : {},
            finish_reason: finish
          }]
        });
      }
      res.write('data: [DONE]\n\n');
      return res.end();
    } else {
      const out = await client.chat({ model, messages, stream: false, options, tools, tool_choice });
      return res.json({
        id: out.id ?? undefined,
        object: 'chat.completion',
        created: Math.floor(Date.now()/1000),
        model,
        choices: [{
          index: 0,
          message: { role: 'assistant', content: out.message?.content ?? '' },
          finish_reason: out.done_reason || 'stop'
        }],
        usage: {
          prompt_tokens: out.prompt_eval_count ?? null,
          completion_tokens: out.eval_count ?? null,
          total_tokens: (out.prompt_eval_count ?? 0) + (out.eval_count ?? 0)
        }
      });
    }
  } catch (e) {
    return res.status(502).json({ error: e.message || 'upstream error' });
  }
});



/*
app.post('/v1/chat/completions', async (req, res) => {
    console.log('POST /v1/chat/completions');
    let { model, messages = [], stream = false, temperature, top_p, max_tokens, tools, tool_choice } = req.body || {};

    let response = client.chat({
      model,
      messages,
        stream,
        options: {
            temperature: temperature !== undefined ? temperature : 0.7,
            top_p: top_p !== undefined ? top_p : 1.0,
            num_predict: max_tokens !== undefined ? max_tokens : 256
        },
        tools,
        tool_choice
    });

    console.log(response)
})
*/

// /v1/embeddings -> ollama.embed
app.post('/v1/embeddings', async (req, res) => {
  try {
    const { model, input } = req.body || {};
    const arr = Array.isArray(input) ? input : [input];
    const out = await client.embed({ model, input: arr });
    const vectors = out.embeddings || out.embedding ? (out.embeddings || [out.embedding]) : arr.map(()=>[]);
    return res.json({
      object: 'list',
      data: vectors.map((v, i) => ({ object: 'embedding', index: i, embedding: v })),
      model
    });
  } catch (e) {
    return res.status(502).json({ error: e.message || 'upstream error' });
  }
});

// catch-all 404 leggibile
app.use((req, res) => {
  res.status(404).json({ error: 'route not found', path: req.originalUrl });
});

app.listen(PORT, () => {
  console.log(`Ollama proxy ON http://localhost:${PORT} -> ${UPSTREAM_URL}`);
});
