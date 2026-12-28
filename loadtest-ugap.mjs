const SUPABASE_URL = "https://pvzkrpfbfejesigkrxob.supabase.co";
const ANON_KEY = "sb_publishable_jwcNHDgC0fq110TU9B3LxA_84DHdxQm";
const QUESTION_ID = "754e36cb-7864-461f-ad62-5203adb7f6c0";

const TIERS = [50, 100, 150, 200, 250, 300, 400, 500];
const CONCURRENCY = 40;
const PAUSE_MS = 5000;

const headers = {
  apikey: ANON_KEY,
  Authorization: `Bearer ${ANON_KEY}`,
  "Content-Type": "application/json",
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

async function runPool(items, worker) {
  const results = new Array(items.length);
  let cursor = 0;

  async function runner() {
    while (cursor < items.length) {
      const i = cursor++;
      const t0 = performance.now();
      try {
        const res = await worker(items[i], i);
        const ms = performance.now() - t0;
        const text = await res.text();
        results[i] = { ok: res.ok, status: res.status, ms, text };
      } catch (err) {
        const ms = performance.now() - t0;
        results[i] = {
          ok: false,
          status: "network_err",
          ms,
          text: err?.message || "fetch failed",
        };
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, items.length) }, () => runner())
  );
  return results;
}

function summarize(label, results) {
  const ok = results.filter((r) => r.ok).length;
  const latencies = results.map((r) => r.ms);
  const codes = {};
  let sampleError = null;

  for (const r of results) {
    if (!r.ok) {
      codes[r.status] = (codes[r.status] || 0) + 1;
      if (!sampleError) sampleError = r.text.slice(0, 180);
    }
  }

  console.log(
    `  ${label}: ${ok}/${results.length} OK | p95=${Math.round(percentile(latencies, 95))}ms | max=${Math.round(percentile(latencies, 100))}ms`
  );
  if (Object.keys(codes).length > 0) {
    console.log(`    errors=${JSON.stringify(codes)} sample=${sampleError}`);
  }
}

async function main() {
  for (const count of TIERS) {
    console.log(`\n=== Tier: ${count} participants ===`);
    const tag = `CapTest-${count}-${Date.now()}`;

    const joinResults = await runPool(
      Array.from({ length: count }, (_, i) => `${tag}-${String(i + 1).padStart(3, "0")}`),
      (display_name) =>
        fetch(`${SUPABASE_URL}/rest/v1/players?select=id`, {
          method: "POST",
          headers: { ...headers, Prefer: "return=representation" },
          body: JSON.stringify({ display_name }),
        })
    );
    summarize("Join", joinResults);

    const playerIds = [];
    for (const r of joinResults) {
      if (r.ok) {
        try {
          const rows = JSON.parse(r.text);
          if (rows?.[0]?.id) playerIds.push(rows[0].id);
        } catch {
          // ignore malformed body
        }
      }
    }

    const readResults = await runPool(
      Array.from({ length: count }),
      () =>
        fetch(`${SUPABASE_URL}/rest/v1/questions?select=id,prompt,options&limit=10`, {
          headers,
        })
    );
    summarize("Read", readResults);

    const submitResults = await runPool(playerIds, (playerId, i) =>
      fetch(`${SUPABASE_URL}/rest/v1/rpc/submit_answer`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          p_player_id: playerId,
          p_question_id: QUESTION_ID,
          p_selected_index: i % 4,
        }),
      })
    );
    summarize("Submit", submitResults);

    await fetch(
      `${SUPABASE_URL}/rest/v1/players?display_name=like.${encodeURIComponent(`${tag}-*`)}`,
      { method: "DELETE", headers }
    );

    if (count !== TIERS[TIERS.length - 1]) {
      await sleep(PAUSE_MS);
    }
  }
}

main().catch(console.error);
