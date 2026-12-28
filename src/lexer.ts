export const VALID_CLASSES = [
  "Cursus",
  "Bloc",
  "Definition",
  "Calcul",
  "Afficher",
  "Verification",
  "Si",
  "Repeter",
] as const;

export const VALID_PROPS = [
  "id", "titre", "niveau", "matiere", "version", "blocs", "themes", "contenu", "nom", "expression", "valeur", "texte",
  "regle", "message_ok", "message_erreur", "condition", "alors", "sinon",
  "nombre", "faire",
] as const;

export interface LexError {
  line: number;
  startCol: number;
  endCol: number;
  message: string;
}

interface StackEntry {
  char: "(" | "[";
  line: number;
  col: number;
}

function isIdentifierStart(char: string): boolean {
  return /[A-Za-z_]/.test(char);
}

function isIdentifierPart(char: string): boolean {
  return /[A-Za-z0-9_]/.test(char);
}

function isDigit(char: string): boolean {
  return /\d/.test(char);
}

function nextNonWhitespace(line: string, index: number): string {
  let cursor = index;
  while (cursor < line.length && /\s/.test(line[cursor] ?? "")) {
    cursor++;
  }
  return line[cursor] ?? "";
}

function addError(
  errors: LexError[],
  line: number,
  startCol: number,
  endCol: number,
  message: string,
): void {
  errors.push({ line, startCol, endCol, message });
}

function collectCustomDefinitions(
  text: string,
  resolver?: (path: string) => string | undefined,
  visited = new Set<string>(),
  includeLibraryBlocks = false,
): {
  names: Set<string>;
  params: Set<string>;
  props: Set<string>;
} {
  const names = new Set<string>();
  const params = new Set<string>();
  const props = new Set<string>();
  const codeOnly = text
    .replace(/\/\/.*$/gm, "")
    .replace(/'(?:\\'|[^'])*'/g, "");

  if (includeLibraryBlocks) {
    for (const match of codeOnly.matchAll(/\b([A-Za-z_][A-Za-z0-9_]*)\s*\(/g)) {
      const name = match[1];
      if (name !== undefined && name !== "definir" && name !== "importer") {
        names.add(name);
      }
    }
  }

  for (const match of text.matchAll(
    /\bdefinir\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*\{([\s\S]*?)\}/g,
  )) {
    if (match[1] !== undefined) {
      names.add(match[1]);
    }
    for (const parameter of match[2]?.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g) ?? []) {
      params.add(parameter[0]);
      props.add(parameter[0]);
    }
    for (const property of match[3]?.matchAll(/\b([A-Za-z_][A-Za-z0-9_]*)\s*:/g) ?? []) {
      props.add(property[1] ?? "");
    }
  }

  if (resolver) {
    for (const match of text.matchAll(/\bimporter\s+'([^']+)'\s*;/g)) {
      const path = match[1];
      if (path === undefined || visited.has(path)) {
        continue;
      }
      const imported = resolver(path);
      if (imported === undefined) {
        continue;
      }
      visited.add(path);
      const definitions = collectCustomDefinitions(
        imported,
        resolver,
        visited,
        true,
      );
      definitions.names.forEach((name) => names.add(name));
      definitions.params.forEach((param) => params.add(param));
      definitions.props.forEach((prop) => props.add(prop));
    }
  }

  return { names, params, props };
}

export function analyze(
  text: string,
  resolver?: (path: string) => string | undefined,
  libraryMode = false,
): LexError[] {
  const errors: LexError[] = [];
  const stack: StackEntry[] = [];
  const blockStack: string[] = [];
  const lines = text.split(/\r?\n/);
  const definitions = collectCustomDefinitions(text, resolver);
  const customNames = definitions.names;
  const customParams = definitions.params;
  const customProps = definitions.props;

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex] ?? "";

    for (let col = 0; col < line.length; col++) {
      const char = line[col] ?? "";

      if (/\s/.test(char)) {
        continue;
      }

      if (char === "/" && line[col + 1] === "/") {
        break;
      }

      if (char === "'") {
        const startCol = col;
        col++;
        let closed = false;

        while (col < line.length) {
          const stringChar = line[col] ?? "";
          if (stringChar === "\\" && line[col + 1] === "'") {
            col += 2;
            continue;
          }
          if (stringChar === "'") {
            closed = true;
            break;
          }
          col++;
        }

        if (!closed) {
          addError(
            errors,
            lineIndex,
            startCol,
            line.length,
            "Chaîne non fermée : guillemet simple attendu.",
          );
        }
        continue;
      }

      if (isIdentifierStart(char)) {
        const startCol = col;
        col++;
        while (col < line.length && isIdentifierPart(line[col] ?? "")) {
          col++;
        }
        const word = line.slice(startCol, col);
        const following = nextNonWhitespace(line, col);

        if (word === "importer" || word === "definir") {
          col--;
          continue;
        } else if (following === "(") {
          blockStack.push(word);
          if (
            !libraryMode &&
            !VALID_CLASSES.includes(word as (typeof VALID_CLASSES)[number]) &&
            !customNames.has(word)
          ) {
            addError(
              errors,
              lineIndex,
              startCol,
              col,
              `Bloc inconnu : '${word}'.`,
            );
          }
        } else if (following === ":") {
          if (
            !libraryMode &&
            blockStack.at(-1) !== "Calcul" &&
            !customProps.has(word) &&
            !VALID_PROPS.includes(word as (typeof VALID_PROPS)[number])
          ) {
            addError(
              errors,
              lineIndex,
              startCol,
              col,
              `Propriété inconnue : '${word}'.`,
            );
          }
        } else {
          const before = line.slice(0, startCol);
          const after = line.slice(col);
          if (
            !customParams.has(word) &&
            (!before.includes(":") || !after.includes(","))
          ) {
            addError(
              errors,
              lineIndex,
              startCol,
              col,
              `Jeton inattendu : '${word}'.`,
            );
          }
        }

        col--;
        continue;
      }

      if (
        isDigit(char) ||
        (char === "-" && isDigit(line[col + 1] ?? "")) ||
        (char === "." && isDigit(line[col + 1] ?? ""))
      ) {
        const startCol = col;
        if (char === "-") {
          col++;
        }
        while (col < line.length && isDigit(line[col] ?? "")) {
          col++;
        }
        if (line[col] === ".") {
          col++;
          while (col < line.length && isDigit(line[col] ?? "")) {
            col++;
          }
        }
        col--;
        continue;
      }

      if (char === "(" || char === "[") {
        stack.push({ char, line: lineIndex, col });
        continue;
      }

      if (char === ")" || char === "]") {
        const expected = char === ")" ? "(" : "[";
        const top = stack.at(-1);
        if (top?.char !== expected) {
          addError(
            errors,
            lineIndex,
            col,
            col + 1,
            `Fermeture '${char}' sans ouverture correspondante.`,
          );
        } else {
          stack.pop();
        }
        if (char === ")") {
          blockStack.pop();
        }
        continue;
      }

      if (
        [",", ":", ";", "{", "}", "=", "+", "-", "*", "/", "~", "%", "<", ">", "!", "&", "|"].includes(char)
      ) {
        continue;
      }

      addError(
        errors,
        lineIndex,
        col,
        col + 1,
        `Jeton inattendu : '${char}'.`,
      );
    }
  }

  for (const entry of stack) {
    addError(
      errors,
      entry.line,
      entry.col,
      entry.col + 1,
      `Ouverture '${entry.char}' sans fermeture correspondante.`,
    );
  }

  return errors;
}
