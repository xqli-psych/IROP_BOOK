import { supabase } from "../config/supabase.js";

async function readAll(table, columns) {
  const rows = [];

  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .order("id")
      .range(offset, offset + 499);

    if (error) throw error;

    rows.push(...data);

    if (data.length < 500) return rows;
  }
}

export async function getResearcherData(req, res) {
  try {
    const [logs, sessions, pages] = await Promise.all([
      readAll("session_logs", "*"),

      readAll(
        "sessions",
        "id,participation_id,session_code,story_id,current_page_number"
      ),

      readAll("story_pages", "id,page_number")
    ]);

    const sessionMap = new Map(
      sessions.map(s => [s.id, s])
    );

    const pageMap = new Map(
      pages.map(p => [p.id, p.page_number])
    );

    const enrichedLogs = logs.map(log => ({
      ...log,

      participation_id:
        log.participation_id ??
        sessionMap.get(log.session_id)?.participation_id,

      session_code:
        sessionMap.get(log.session_id)?.session_code,

      page_number:
        pageMap.get(log.page_id)
    }));

    enrichedLogs.sort((a, b) =>
      String(b.created_at).localeCompare(
        String(a.created_at)
      )
    );

    res.json({
      sessions,
      logs: enrichedLogs
    });

  } catch (error) {
    console.error(
      "Researcher data retrieval failed",
      error
    );

    res.status(500).json({
      error: "Could not retrieve research data."
    });
  }
}