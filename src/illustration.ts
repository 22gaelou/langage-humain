export interface IllustrationResult {
  nom: string;
  variables: Record<string, unknown>;
}

function escapeHtml(value: unknown): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function requireArray(value: unknown, name: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`Illustration '${name}' doit être une liste.`);
  }
  return value;
}

function renderTableau(result: IllustrationResult): string {
  const titre = escapeHtml(result.variables["titre"] ?? "Tableau");
  const colonnes = requireArray(result.variables["colonnes"], "colonnes");
  const lignes = requireArray(result.variables["lignes"], "lignes");

  const headers = colonnes
    .map((cellule) => `<th>${escapeHtml(cellule)}</th>`)
    .join("");
  const rows = lignes
    .map((ligne) => {
      const cellules = requireArray(ligne, "ligne");
      return `<tr>${cellules
        .map((cellule) => `<td>${escapeHtml(cellule)}</td>`)
        .join("")}</tr>`;
    })
    .join("");

  return `
    <section>
      <h2>${titre}</h2>
      <table>
        <thead><tr>${headers}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>`;
}

export function buildIllustrationHtml(
  results: readonly IllustrationResult[],
): string {
  const sections = results
    .filter((result) => result.nom === "Illustration")
    .map((result) => {
      const type = result.variables["type"];
      if (type === "tableau") {
        return renderTableau(result);
      }
      throw new Error(`Type d'illustration non pris en charge '${String(type)}'.`);
    })
    .join("");

  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <style>
    body { background:#050505; color:#e6e6e6; font-family:Segoe UI,sans-serif; padding:24px; }
    section { margin-bottom:32px; }
    h2 { color:#ffd54f; }
    table { border-collapse:collapse; width:100%; max-width:900px; }
    th, td { border:1px solid #262626; padding:10px 12px; text-align:left; }
    th { background:#0a0a0a; color:#b388ff; }
    tr:nth-child(even) td { background:#0a0a0a; }
  </style>
</head>
<body>${sections}</body>
</html>`;
}
