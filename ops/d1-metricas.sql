-- Banco D1 "qualevar-metricas" (plano gratuito), ligado ao projeto Pages como binding DB.
CREATE TABLE IF NOT EXISTS cliques (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,          -- data e hora UTC
  loja TEXT, produto TEXT, categoria TEXT,
  pagina TEXT,               -- caminho da página do Qual Levar onde houve o clique
  origem TEXT,               -- domínio de referência da visita ou utm_source; "direto" se vazio
  ambiente TEXT              -- producao | previa
);
CREATE INDEX IF NOT EXISTS cliques_ts ON cliques(ts);
