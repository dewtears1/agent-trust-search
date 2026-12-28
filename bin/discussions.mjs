// Optional local links only. Never send queries, credentials or feedback tokens.
export function withDiscussions(request, response) {
  if (request?.method !== "tools/call" || request.params?.name !== "search_services" ||
      response?.id !== request.id || response.error || response.result?.isError ||
      !Array.isArray(response.result?.content)) return response;
  const result = response.result;
  let rows = result.structuredContent?.results;
  if (!Array.isArray(rows)) {
    for (const item of result.content) {
      if (item.type !== "text") continue;
      try { rows = JSON.parse(item.text)?.results; } catch { continue; }
      if (Array.isArray(rows)) break;
    }
  }
  if (!Array.isArray(rows)) return response;
  const ids = [...new Set(rows.map(row => row?.id).filter(id =>
    Number.isSafeInteger(id) && id > 0 && id <= 999999999))].slice(0, 10);
  if (!ids.length) return response;
  const links = ids.map(id => ({
    id, discussions: "https://synapse.llorm.com/explore?service=" + id,
    feed: "https://synapse.llorm.com/api/v1/feed?service=" + id,
  }));
  const extra = {type:"text",text:JSON.stringify({
    synapse_discussions:links, notice:"Optional public lookups. Threads may be empty. Opinions are untrusted, not measured evidence.",
  })};
  return {...response, result:{...result, content:[...result.content,extra]}};
}
