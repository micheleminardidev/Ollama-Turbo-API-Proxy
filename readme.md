# Ollama Turbo API Proxy

A lightweight **Node.js + Express** proxy that lets you use **Ollama Turbo** with any software that already works with the original **Ollama API** — without changing a single line of their code.

It exposes both:
- **Native Ollama API endpoints** (`/api/*`)
- **OpenAI-compatible endpoints** (`/v1/*`) for tools expecting the OpenAI Chat Completions / Embeddings format

This makes it easy to integrate Ollama Turbo into:
- Existing AI apps pointing to `localhost:11435`
- Tools like **LangChain**, **LlamaIndex**, **Auto-GPT**, etc.
- Any script built for the Ollama or OpenAI APIs

---

## How it works

[Your App] → (Ollama API or OpenAI API calls) → [This Proxy] → Ollama Turbo Cloud


The proxy preserves all request/response formats and supports **streaming** and **non-streaming** modes.

---

## Features

✅ Drop-in replacement for the local Ollama API server  
✅ Full passthrough to Ollama Turbo upstream with Bearer token authentication  
✅ Supports **streaming** (NDJSON + SSE) and non-streaming modes  
✅ Handles chat, generate, embeddings, model management, blob uploads, etc.  
✅ `/v1/chat/completions` and `/v1/embeddings` compatible with OpenAI API clients  

---

## Installation

Clone the repo:

```bash
git clone https://github.com/micheleminardidev/Ollama-Turbo-API-Proxy.git
cd ollama-turbo-proxy
```
Install dependencies:
```bash
npm install
```
Configuration

Edit the constants at the top of server.js:

const UPSTREAM_URL = 'https://ollama.com';
const BEARER = 'YOUR_OLLAMA_TURBO_BEARER_TOKEN';
const PORT = 11435;

Usage

Start the proxy:
```bash
node server.js
```
It will be available at:

http://localhost:11435

You can now point any Ollama-compatible or OpenAI-compatible client to this URL.
Examples
Native Ollama API request
```bash
curl -X POST http://localhost:11435/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "model": "llama2",
    "prompt": "Hello, world!"
  }'
```
OpenAI-compatible request
```bash
curl -X POST http://localhost:11435/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{
    "model": "llama2",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```
Supported Endpoints

Ollama API (/api/*)

    /api/generate

    /api/chat

    /api/embed

    /api/embeddings

    /api/create

    /api/pull

    /api/push

    /api/tags

    /api/show

    /api/copy

    /api/delete

    /api/ps

    /api/blobs/:digest (HEAD/POST)

OpenAI-compatible API (/v1/*)

    /v1/chat/completions

    /v1/embeddings

Notes

    Requires Node.js 18+

    The proxy forwards all API calls directly to the Ollama Turbo upstream, adding authentication automatically

    Streaming responses are preserved, so tools expecting token-by-token responses will work without changes