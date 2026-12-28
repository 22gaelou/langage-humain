export interface IllustrationResult {
  nom: string;
  variables: Record<string, unknown>;
}

export interface IllustrationAnswer {
  ok: boolean;
  message: string;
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

function requireNumber(value: unknown, name: string): number {
  const numberValue = Number(value);
  if (!Number.isFinite(numberValue)) {
    throw new Error(`Illustration '${name}' doit être un nombre fini.`);
  }
  return numberValue;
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
    <h2>${titre}</h2>
    <table>
      <thead><tr>${headers}</tr></thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function renderFraction(result: IllustrationResult): string {
  const titre = escapeHtml(result.variables["titre"] ?? "Fraction");
  const numerateur = requireNumber(
    result.variables["numerateur"],
    "numerateur",
  );
  const denominateur = requireNumber(
    result.variables["denominateur"],
    "denominateur",
  );
  if (denominateur <= 0) {
    throw new Error("Illustration 'denominateur' doit être supérieur à zéro.");
  }
  const ratio = Math.max(
    0,
    Math.min(1, numerateur / denominateur),
  );
  const percent = ratio * 100;

  return `
    <h2>${titre}</h2>
    <div class="fraction-layout">
      <div class="fraction" aria-label="${escapeHtml(numerateur)} sur ${escapeHtml(denominateur)}">
        <span>${escapeHtml(numerateur)}</span>
        <span class="fraction-bar"></span>
        <span>${escapeHtml(denominateur)}</span>
      </div>
      <div class="pie" style="--fraction:${percent}%">
        <span>${percent.toFixed(0)}%</span>
      </div>
    </div>`;
}

function renderDroiteNumerique(result: IllustrationResult): string {
  const titre = escapeHtml(result.variables["titre"] ?? "Droite numérique");
  const minimum = requireNumber(result.variables["minimum"], "minimum");
  const maximum = requireNumber(result.variables["maximum"], "maximum");
  const valeur = requireNumber(result.variables["valeur"], "valeur");
  if (maximum <= minimum) {
    throw new Error("Illustration 'maximum' doit dépasser 'minimum'.");
  }
  const position = Math.max(
    0,
    Math.min(100, ((valeur - minimum) / (maximum - minimum)) * 100),
  );

  return `
    <h2>${titre}</h2>
    <div class="number-line" style="--position:${position}%">
      <span class="number-line-label min">${escapeHtml(minimum)}</span>
      <span class="number-line-label max">${escapeHtml(maximum)}</span>
      <span class="number-line-value">${escapeHtml(valeur)}</span>
    </div>`;
}

function renderRectangle(result: IllustrationResult): string {
  const titre = escapeHtml(result.variables["titre"] ?? "Rectangle");
  const largeur = requireNumber(result.variables["largeur"], "largeur");
  const hauteur = requireNumber(result.variables["hauteur"], "hauteur");
  if (largeur <= 0 || hauteur <= 0) {
    throw new Error("Illustration 'largeur' et 'hauteur' doivent être positives.");
  }
  const ratio = Math.max(0.2, Math.min(3, largeur / hauteur));

  return `
    <h2>${titre}</h2>
    <div class="shape-layout">
      <div class="rectangle" style="--ratio:${ratio}">
        <span>${escapeHtml(largeur)} × ${escapeHtml(hauteur)}</span>
      </div>
      <p>Longueur : ${escapeHtml(largeur)} — largeur : ${escapeHtml(hauteur)}</p>
    </div>`;
}

function renderCercle(result: IllustrationResult): string {
  const titre = escapeHtml(result.variables["titre"] ?? "Cercle");
  const rayon = requireNumber(result.variables["rayon"], "rayon");
  if (rayon <= 0) {
    throw new Error("Illustration 'rayon' doit être positif.");
  }

  return `
    <h2>${titre}</h2>
    <div class="circle-layout">
      <div class="circle">
        <span class="radius-line"></span>
        <span>r = ${escapeHtml(rayon)}</span>
      </div>
    </div>`;
}

function renderQuestion(result: IllustrationResult): string {
    const titre = escapeHtml(result.variables["titre"] ?? "Question");
    const consigne = escapeHtml(
      result.variables["consigne"] ?? "Entrez votre réponse.",
    );
    const champs = requireArray(result.variables["champs"], "champs");
    const inputs = champs
      .map((champ, index) => {
        const name = escapeHtml(champ);
        return `
          <label for="answer-${index}">
            ${name}
            <input id="answer-${index}" name="${name}" autocomplete="off" required>
          </label>`;
      })
      .join("");

    return `
      <h2>${titre}</h2>
      <p>${consigne}</p>
      <form class="question-form">
        ${inputs}
        <button type="submit">Vérifier</button>
      </form>
      <p class="feedback" aria-live="polite"></p>`;
}

function renderIllustration(result: IllustrationResult): string {
  const type = String(result.variables["type"] ?? "");
  switch (type) {
    case "tableau":
      return renderTableau(result);
    case "fraction":
      return renderFraction(result);
    case "droite_numerique":
      return renderDroiteNumerique(result);
    case "rectangle":
      return renderRectangle(result);
    case "cercle":
      return renderCercle(result);
    case "question":
      return renderQuestion(result);
    default:
      throw new Error(`Type d'illustration non pris en charge '${type}'.`);
  }

}

export function validateIllustrationAnswer(
  result: IllustrationResult,
  answers: Record<string, string>,
): IllustrationAnswer {
  const champs = requireArray(result.variables["champs"], "champs");
  const attendues = requireArray(
    result.variables["reponses_attendues"],
    "reponses_attendues",
  );
  if (champs.length !== attendues.length) {
    throw new Error(
      "Illustration 'champs' et 'reponses_attendues' doivent avoir la même longueur.",
    );
  }

  const ok = champs.every((champ, index) => {
    const answer = answers[String(champ)]?.trim() ?? "";
    const expected = attendues[index];
    if (typeof expected === "number") {
      return Number(answer) === expected;
    }
    return answer === String(expected ?? "").trim();
  });

  if (ok) {
    return {
      ok: true,
      message: String(
        result.variables["message_ok"] ?? "Réponse correcte.",
      ),
    };
  }

  const message = String(
    result.variables["message_erreur"] ??
      "Réponse incorrecte. Continuez jusqu'à trouver la bonne réponse.",
  );
  return {
    ok: false,
    message: `${message} Continuez jusqu'à trouver la bonne réponse.`,
  };
}

export function buildIllustrationHtml(
  results: readonly IllustrationResult[],
  nonce = "",
): string {
  const illustrations = results.filter(
    (result) => result.nom === "Illustration",
  );
  const options = illustrations
    .map(
      (result, index) =>
        `<option value="${index}">${escapeHtml(
          result.variables["titre"] ?? `Illustration ${index + 1}`,
        )}</option>`,
    )
    .join("");
  const sections = illustrations
    .map(
      (result, index) =>
        `<section data-illustration="${index}" ${
          index === 0 ? "" : 'hidden'
        }>${renderIllustration(result)}</section>`,
    )
    .join("");
  const scriptNonce = nonce ? ` nonce="${nonce}"` : "";
  const script = `
    <script${scriptNonce}>
      const vscode = acquireVsCodeApi();
      const selector = document.getElementById('illustration-selector');
      selector.addEventListener('change', () => {
        document.querySelectorAll('[data-illustration]').forEach((section) => {
          section.hidden = section.dataset.illustration !== selector.value;
        });
      });
      document.querySelectorAll('.question-form').forEach((form) => {
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const answers = {};
          new FormData(form).forEach((value, key) => {
            answers[key] = String(value);
          });
          vscode.postMessage({
            type: 'answer',
            illustrationIndex: form.closest('[data-illustration]').dataset.illustration,
            answers,
          });
        });
      });
      window.addEventListener('message', (event) => {
        const message = event.data;
        if (message.type !== 'feedback') {
          return;
        }
        const section = document.querySelector(
          '[data-illustration="' + message.illustrationIndex + '"]'
        );
        const feedback = section?.querySelector('.feedback');
        if (feedback) {
          feedback.textContent = message.message;
          feedback.className = 'feedback ' + (message.ok ? 'success' : 'error');
        }
      });
    </script>`;

  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy"
    content="default-src 'none'; style-src 'unsafe-inline'; script-src ${nonce ? `'nonce-${nonce}'` : "'unsafe-inline'"}">
  <style>
    body { background:#050505; color:#e6e6e6; font-family:Segoe UI,sans-serif; padding:24px; }
    .launcher { display:flex; gap:12px; align-items:center; margin-bottom:24px; }
    select { background:#0a0a0a; color:#e6e6e6; border:1px solid #262626; padding:8px 12px; }
    h2 { color:#ffd54f; }
    table { border-collapse:collapse; width:100%; max-width:900px; }
    th, td { border:1px solid #262626; padding:10px 12px; text-align:left; }
    th { background:#0a0a0a; color:#b388ff; }
    tr:nth-child(even) td { background:#0a0a0a; }
    .fraction-layout,.shape-layout,.circle-layout { display:flex; gap:24px; align-items:center; }
    .fraction { display:flex; flex-direction:column; align-items:center; font-size:28px; }
    .fraction-bar { width:60px; border-top:3px solid #ffd54f; margin:4px 0; }
    .pie { width:180px; height:180px; border-radius:50%; display:grid; place-items:center;
      background:conic-gradient(#64b5f6 var(--fraction),#262626 0); }
    .pie span { background:#050505; border-radius:50%; padding:18px; }
    .number-line { position:relative; height:80px; margin:40px 20px 0; border-top:3px solid #64b5f6; }
    .number-line::before { content:''; position:absolute; left:var(--position); top:-12px;
      width:22px; height:22px; border-radius:50%; background:#ffd54f; transform:translateX(-50%); }
    .number-line-label { position:absolute; top:12px; }
    .number-line-label.min { left:0; } .number-line-label.max { right:0; }
    .number-line-value { position:absolute; left:var(--position); top:-46px; transform:translateX(-50%);
      color:#ffd54f; font-weight:bold; }
    .rectangle { width:calc(180px * var(--ratio)); max-width:340px; height:180px; border:3px solid #64b5f6;
      display:grid; place-items:center; background:#0a0a0a; }
    .circle { width:180px; height:180px; border:3px solid #64b5f6; border-radius:50%;
      display:grid; place-items:center; position:relative; background:#0a0a0a; }
    .radius-line { position:absolute; left:50%; top:50%; width:50%; border-top:2px solid #ffd54f; }
    .question-form { display:grid; gap:14px; max-width:420px; }
    .question-form label { display:grid; gap:6px; color:#b388ff; }
    input { background:#0a0a0a; color:#e6e6e6; border:1px solid #262626; padding:10px; }
    button { background:#64b5f6; color:#050505; border:0; padding:10px 16px; font-weight:bold; cursor:pointer; }
    .feedback.success { color:#9ccc9c; } .feedback.error { color:#ff6b6b; }
  </style>
</head>
<body>
  <div class="launcher">
    <label for="illustration-selector">Illustration :</label>
    <select id="illustration-selector">${options}</select>
  </div>
  ${sections}
  ${script}
</body>
</html>`;
}
