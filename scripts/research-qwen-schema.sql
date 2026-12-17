CREATE TABLE IF NOT EXISTS research_qwen_events (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,
  payload TEXT NOT NULL CHECK(json_valid(payload))
);
CREATE TRIGGER IF NOT EXISTS research_qwen_events_no_update
BEFORE UPDATE ON research_qwen_events BEGIN SELECT RAISE(ABORT, 'Review events are immutable'); END;
CREATE TRIGGER IF NOT EXISTS research_qwen_events_no_delete
BEFORE DELETE ON research_qwen_events BEGIN SELECT RAISE(ABORT, 'Review events are immutable'); END;
CREATE TABLE IF NOT EXISTS research_qwen_lyrics (
  document_id TEXT NOT NULL,
  lyrics_hash TEXT NOT NULL,
  text TEXT NOT NULL,
  PRIMARY KEY (document_id, lyrics_hash)
);

CREATE TABLE IF NOT EXISTS research_qwen_extra_lyrics (
  document_id TEXT NOT NULL,
  lyrics_hash TEXT NOT NULL,
  text TEXT NOT NULL,
  PRIMARY KEY (document_id, lyrics_hash)
);
CREATE VIEW IF NOT EXISTS research_qwen_all_lyrics AS
SELECT document_id, lyrics_hash, text FROM research_qwen_lyrics
UNION ALL
SELECT document_id, lyrics_hash, text FROM research_qwen_extra_lyrics;
