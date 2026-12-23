CREATE TABLE IF NOT EXISTS novel_contents (
  uid TEXT NOT NULL,
  id TEXT NOT NULL,
  content_html TEXT NOT NULL,
  content_updated_at INTEGER NOT NULL DEFAULT 0,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  sha256 TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (uid, id)
);

CREATE INDEX IF NOT EXISTS idx_novel_contents_uid_cu
  ON novel_contents(uid, content_updated_at);
