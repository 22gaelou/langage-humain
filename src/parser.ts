import { VALID_CLASSES } from "./lexer.js";

export type AstValue =
  | number
  | string
  | boolean
  | AstIdentifier
  | AstInterpolation
  | AstExpression
  | AstUnit
  | AstArray
  | AstBlock;

export interface AstIdentifier {
  kind: "identifier";
  name: string;
}

export interface AstInterpolation {
  kind: "interpolation";
  name: string;
}

export interface AstExpression {
  kind: "expression";
  operator: string;
  left: AstValue;
  right?: AstValue;
}

export interface AstUnit {
  kind: "unit";
  value: number;
  unit: string;
}

export interface AstArray {
  kind: "array";
  values: AstValue[];
}

export interface AstBlock {
  kind: "block";
  name: string;
  properties: Map<string, AstValue>;
  line: number;
  column: number;
}

export interface AstDefinition {
  kind: "definition";
  name: string;
  parameters: Map<string, AstValue | undefined>;
  properties: Map<string, AstValue>;
}

export interface ParseError {
  line: number;
  startCol: number;
  endCol: number;
  message: string;
}

export interface ParseResult {
  root: AstBlock[];
  definitions: Set<string>;
  customProperties: Map<string, Set<string>>;
  customDefinitions: Map<string, AstDefinition>;
  libraryBlocks: Set<string>;
  errors: ParseError[];
}

interface Token {
  kind: "identifier" | "number" | "string" | "symbol";
  value: string;
  line: number;
  column: number;
}

const PROPERTY_SCHEMA: Readonly<Record<string, ReadonlySet<string>>> = {
  Cursus: new Set([
    "id",
    "titre",
    "niveau",
    "matiere",
    "version",
    "blocs",
    "themes",
  ]),
  Bloc: new Set(["id", "titre", "niveau", "matiere", "contenu"]),
  Definition: new Set(["nom", "expression"]),
  Afficher: new Set(["valeur", "texte"]),
  Verification: new Set(["regle", "message_ok", "message_erreur"]),
  Si: new Set(["condition", "alors", "sinon"]),
  Repeter: new Set(["nombre", "faire"]),
};

const BINARY_OPERATORS = [
  "||", "&&", "==", "!=", "<=", ">=", "<", ">", "+", "-", "*", "/", "~/", "%",
];

const OPERATOR_PRECEDENCE: Readonly<Record<string, number>> = {
  "||": 1,
  "&&": 2,
  "==": 3,
  "!=": 3,
  "<": 4,
  "<=": 4,
  ">": 4,
  ">=": 4,
  "+": 5,
  "-": 5,
  "*": 6,
  "/": 6,
  "~/": 6,
  "%": 6,
};

function tokenize(text: string): { tokens: Token[]; errors: ParseError[] } {
  const tokens: Token[] = [];
  const errors: ParseError[] = [];
  let line = 0;
  let column = 0;

  while (column < text.length) {
    const char = text[column] ?? "";
    const next = text[column + 1] ?? "";

    if (char === "\r" && next === "\n") {
      line++;
      column += 2;
      continue;
    }
    if (char === "\n") {
      line++;
      column++;
      continue;
    }
    if (/\s/.test(char)) {
      column++;
      continue;
    }
    if (char === "/" && next === "/") {
      while (column < text.length && text[column] !== "\n") {
        column++;
      }
      continue;
    }
    if (char === "'") {
      const startLine = line;
      const startColumn = column;
      let value = "";
      column++;
      let closed = false;
      while (column < text.length) {
        const current = text[column] ?? "";
        if (current === "\\" && text[column + 1] === "'") {
          value += "'";
          column += 2;
          continue;
        }
        if (current === "'") {
          closed = true;
          column++;
          break;
        }
        if (current === "\n") {
          line++;
          column++;
          continue;
        }
        value += current;
        column++;
      }
      if (!closed) {
        errors.push({
          line: startLine,
          startCol: startColumn,
          endCol: column,
          message: "Chaîne non fermée.",
        });
      } else {
        tokens.push({ kind: "string", value, line: startLine, column: startColumn });
      }
      continue;
    }
    if (/[A-Za-z_]/.test(char)) {
      const start = column;
      const startLine = line;
      const startColumn = column;
      while (/[A-Za-z0-9_]/.test(text[column] ?? "")) {
        column++;
      }
      tokens.push({
        kind: "identifier",
        value: text.slice(start, column),
        line: startLine,
        column: startColumn,
      });
      continue;
    }
    if (/\d/.test(char) || (char === "-" && /\d/.test(next)) || (char === "." && /\d/.test(next))) {
      const start = column;
      const startLine = line;
      const startColumn = column;
      if (char === "-") {
        column++;
      }
      while (/\d/.test(text[column] ?? "")) {
        column++;
      }
      if (text[column] === ".") {
        column++;
        while (/\d/.test(text[column] ?? "")) {
          column++;
        }
      }
      tokens.push({
        kind: "number",
        value: text.slice(start, column),
        line: startLine,
        column: startColumn,
      });
      continue;
    }

    const twoChars = char + next;
    if (BINARY_OPERATORS.includes(twoChars)) {
      tokens.push({ kind: "symbol", value: twoChars, line, column });
      column += 2;
      continue;
    }
    if ("(),[]{}:;=+-*/<>$~%".includes(char)) {
      tokens.push({ kind: "symbol", value: char, line, column });
      column++;
      continue;
    }

    errors.push({
      line,
      startCol: column,
      endCol: column + 1,
      message: `Jeton inattendu '${char}'.`,
    });
    column++;
  }

  return { tokens, errors };
}

class Parser {
  private index = 0;
  private readonly errors: ParseError[] = [];
  private readonly definitions = new Set<string>();
  private readonly customProperties = new Map<string, Set<string>>();
  private readonly customDefinitions = new Map<string, AstDefinition>();
  private readonly libraryBlocks = new Set<string>();

  constructor(
    private readonly tokens: Token[],
    initialErrors: ParseError[],
    private readonly importResolver?: (path: string) => string | undefined,
    private readonly visitedImports = new Set<string>(),
    private readonly libraryMode = false,
  ) {
    this.errors.push(...initialErrors);
  }

  parse(): ParseResult {
    const root: AstBlock[] = [];
    while (this.peek()) {
      if (this.peekValue("importer")) {
        this.parseImport();
      } else if (this.peekValue("definir")) {
        this.parseDefinition();
      } else {
        const block = this.parseBlock();
        if (block) {
          root.push(block);
        }
        this.consumeOptional(",");
        this.consumeOptional(";");
      }
    }
    return {
      root,
      definitions: this.definitions,
      customProperties: this.customProperties,
      customDefinitions: this.customDefinitions,
      libraryBlocks: this.libraryBlocks,
      errors: this.errors,
    };
  }

  private peek(): Token | undefined {
    return this.tokens[this.index];
  }

  private peekValue(value: string): boolean {
    return this.peek()?.value === value;
  }

  private consume(value?: string): Token | undefined {
    const token = this.peek();
    if (!token || (value !== undefined && token.value !== value)) {
      return undefined;
    }
    this.index++;
    return token;
  }

  private consumeOptional(value: string): void {
    if (this.peekValue(value)) {
      this.index++;
    }
  }

  private error(token: Token | undefined, message: string): void {
    const current = token ?? this.tokens.at(-1);
    this.errors.push({
      line: current?.line ?? 0,
      startCol: current?.column ?? 0,
      endCol: (current?.column ?? 0) + (current?.value.length ?? 1),
      message,
    });
  }

  private parseImport(): void {
    this.consume("importer");
    const path = this.consume();
    if (path?.kind !== "string") {
      this.error(this.peek(), "Un chemin d'import doit être une chaîne.");
      return;
    }
    if (!this.consume(";")) {
      this.error(this.peek(), "Point-virgule attendu après importer.");
    }
    if (!this.importResolver) {
      this.error(path, `Import introuvable '${path.value}'.`);
      return;
    }
    if (this.visitedImports.has(path.value)) {
      return;
    }
    const importedText = this.importResolver(path.value);
    if (importedText === undefined) {
      this.error(path, `Import introuvable '${path.value}'.`);
      return;
    }
    this.visitedImports.add(path.value);
    const imported = parseDocument(
      importedText,
      this.importResolver,
      this.visitedImports,
      true,
    );
    this.errors.push(...imported.errors);
    for (const definition of imported.definitions) {
      this.definitions.add(definition);
    }
    for (const [name, properties] of imported.customProperties) {
      this.customProperties.set(name, properties);
    }
    for (const [name, definition] of imported.customDefinitions) {
      this.customDefinitions.set(name, definition);
    }
    for (const name of collectLibraryBlockNames(importedText)) {
      this.definitions.add(name);
      this.libraryBlocks.add(name);
    }
  }

  private parseDefinition(): void {
    this.consume("definir");
    const name = this.consume();
    if (name?.kind !== "identifier") {
      this.error(this.peek(), "Nom de bloc personnalisé attendu.");
      return;
    }
    this.definitions.add(name.value);
    const properties = new Set<string>();
    const parameters = new Map<string, AstValue | undefined>();
    if (!this.consume("(")) {
      this.error(this.peek(), "'(' attendu après le nom du bloc personnalisé.");
    }
    while (this.peek() && !this.peekValue(")") && !this.peekValue("{")) {
      const parameter = this.consume();
      if (parameter?.kind !== "identifier") {
        this.error(parameter, "Nom de paramètre attendu.");
        break;
      }
      properties.add(parameter.value);
      let defaultValue: AstValue | undefined;
      if (this.consume(":")) {
        defaultValue = this.parseValue();
      }
      parameters.set(parameter.value, defaultValue);
      this.consumeOptional(",");
    }
    this.customProperties.set(name.value, properties);
    this.consumeOptional(")");
    if (!this.consume("{")) {
      this.error(this.peek(), "'{' attendu après la définition.");
      return;
    }
    const body = new Map<string, AstValue>();
    while (this.peek() && !this.peekValue("}")) {
      const property = this.consume();
      if (!property || property.kind !== "identifier") {
        this.error(property, "Nom de propriété attendu dans la définition.");
        break;
      }
      if (!this.consume(":")) {
        this.error(this.peek(), "':' attendu après la propriété.");
        break;
      }
      const value = this.parseValue();
      if (value !== undefined) {
        body.set(property.value, value);
      }
      if (!this.consume(",")) {
        if (!this.peekValue("}")) {
          this.error(this.peek(), "',' attendu après la propriété.");
        }
        break;
      }
    }
    this.consume("}");
    this.customDefinitions.set(name.value, {
      kind: "definition",
      name: name.value,
      parameters,
      properties: body,
    });
  }

  private parseBlock(): AstBlock | undefined {
    const nameToken = this.consume();
    if (!nameToken || nameToken.kind !== "identifier") {
      this.error(nameToken, "Nom de bloc attendu.");
      return undefined;
    }
    const validName =
      VALID_CLASSES.includes(nameToken.value as (typeof VALID_CLASSES)[number]) ||
      this.definitions.has(nameToken.value) ||
      this.libraryMode;
    if (!validName) {
      this.error(nameToken, `Bloc inconnu '${nameToken.value}'.`);
    }
    if (!this.consume("(")) {
      this.error(this.peek(), "'(' attendu après le nom du bloc.");
      return undefined;
    }

    const properties = new Map<string, AstValue>();
    while (this.peek() && !this.peekValue(")") && !this.peekValue("}")) {
      const property = this.consume();
      if (!property || property.kind !== "identifier") {
        this.error(property, "Nom de propriété attendu.");
        break;
      }
      if (!this.consume(":")) {
        this.error(this.peek(), "':' attendu après la propriété.");
        break;
      }
      const value = this.parseValue();
      if (value !== undefined) {
        properties.set(property.value, value);
      }
      const schema =
        this.customProperties.get(nameToken.value) ??
        PROPERTY_SCHEMA[nameToken.value];
      if (
        schema &&
        !schema.has(property.value) &&
        nameToken.value !== "Calcul" &&
        !this.libraryMode
      ) {
        this.error(property, `Propriété '${property.value}' invalide dans ${nameToken.value}.`);
      }
      if (!this.consume(",")) {
        if (!this.peekValue(")")) {
          this.error(this.peek(), "',' attendu après la propriété.");
        }
        break;
      }
    }
    if (!this.consume(")")) {
      this.error(this.peek(), "')' attendu après le bloc.");
    }

    return {
      kind: "block",
      name: nameToken.value,
      properties,
      line: nameToken.line,
      column: nameToken.column,
    };
  }

  private parseValue(): AstValue | undefined {
    const token = this.peek();
    if (!token) {
      return undefined;
    }
    if (token.kind === "identifier" && this.tokens[this.index + 1]?.value === "(") {
      return this.parseBlock();
    }
    if (token.value === "[") {
      return this.parseArray();
    }
    if (token.value === "$") {
      this.consume("$");
      const name = this.consume();
      if (name?.kind === "identifier") {
        return { kind: "interpolation", name: name.value };
      }
      this.error(name, "Nom de variable attendu après '$'.");
      return undefined;
    }
    if (token.value === "-") {
      this.consume("-");
      const value = this.parsePrimary();
      if (typeof value === "number") {
        return -value;
      }
      if (value !== undefined) {
        return { kind: "expression", operator: "-", left: 0, right: value };
      }
      return undefined;
    }
    return this.parseExpression();
  }

  private parseArray(): AstArray {
    this.consume("[");
    const values: AstValue[] = [];
    while (this.peek() && !this.peekValue("]")) {
      const value = this.parseValue();
      if (value !== undefined) {
        values.push(value);
      }
      if (!this.consume(",")) {
        break;
      }
    }
    this.consume("]");
    return { kind: "array", values };
  }

  private parseExpression(minPrecedence = 0): AstValue | undefined {
    let left = this.parsePrimary();
    if (left === undefined) {
      return undefined;
    }
    while (true) {
      const operator = this.peek()?.value;
      if (operator === undefined) {
        break;
      }
      const precedence =
        OPERATOR_PRECEDENCE[operator];
      if (
        precedence === undefined ||
        precedence < minPrecedence
      ) {
        break;
      }
      this.consume();
      const right = this.parseExpression(precedence + 1);
      if (right !== undefined && left !== undefined) {
        left = { kind: "expression", operator, left, right };
      }
    }
    if (
      typeof left === "number" &&
      this.peek()?.kind === "identifier"
    ) {
      const unit = this.consume();
      if (unit) {
        return { kind: "unit", value: left, unit: unit.value };
      }
    }
    return left;
  }

  private parsePrimary(): AstValue | undefined {
    const token = this.consume();
    if (!token) {
      return undefined;
    }
    if (token.kind === "number") {
      const value = Number(token.value);
      if (this.peek()?.kind === "identifier") {
        const unit = this.consume();
        if (unit) {
          return { kind: "unit", value, unit: unit.value };
        }
      }
      return value;
    }
    if (token.kind === "string") {
      return token.value;
    }
    if (token.kind === "identifier") {
      if (token.value === "true") {
        return true;
      }
      if (token.value === "false") {
        return false;
      }
      return { kind: "identifier", name: token.value };
    }
    if (token.value === "(") {
      const value = this.parseExpression();
      this.consume(")");
      return value;
    }
    this.error(token, `Valeur attendue, trouvé '${token.value}'.`);
    return undefined;
  }
}

function validateValue(
  value: AstValue,
  environment: Set<string>,
  errors: ParseError[],
  block: AstBlock,
  customDefinitions: Map<string, AstDefinition>,
): void {
  if (typeof value === "number" || typeof value === "boolean") {
    return;
  }
  if (typeof value === "string") {
    for (const match of value.matchAll(/\$([A-Za-z_][A-Za-z0-9_]*)/g)) {
      const name = match[1];
      if (name !== undefined && !environment.has(name)) {
        errors.push({
          line: block.line,
          startCol: block.column,
          endCol: block.column + block.name.length,
          message: `Variable non définie '$${name}'.`,
        });
      }
    }
    return;
  }
  if (value.kind === "identifier" || value.kind === "interpolation") {
    if (!environment.has(value.name)) {
      errors.push({
        line: block.line,
        startCol: block.column,
        endCol: block.column + block.name.length,
        message: `Variable non définie '${value.name}'.`,
      });
    }
    return;
  }
  if (value.kind === "expression") {
    validateValue(value.left, environment, errors, block, customDefinitions);
    if (value.right !== undefined) {
      validateValue(value.right, environment, errors, block, customDefinitions);
    }
    return;
  }
  if (value.kind === "array") {
    for (const item of value.values) {
      validateValue(item, environment, errors, block, customDefinitions);
    }
    return;
  }
  if (value.kind === "unit") {
    return;
  }
  if (value.kind === "block") {
    validateBlock(value, environment, errors, customDefinitions);
  }
}

function validateBlock(
  block: AstBlock,
  environment: Set<string>,
  errors: ParseError[],
  customDefinitions: Map<string, AstDefinition>,
): void {
  if (block.name === "Calcul") {
    for (const [name, value] of block.properties) {
      validateValue(value, environment, errors, block, customDefinitions);
      environment.add(name);
    }
    return;
  }

  for (const value of block.properties.values()) {
    validateValue(value, environment, errors, block, customDefinitions);
  }
  const definition = customDefinitions.get(block.name);
  if (definition !== undefined) {
    for (const name of definition.properties.keys()) {
      environment.add(name);
    }
  }
}

function validateVariables(
  root: AstBlock[],
  customDefinitions: Map<string, AstDefinition>,
  errors: ParseError[],
): void {
  const environment = new Set<string>();
  for (const block of root) {
    validateBlock(block, environment, errors, customDefinitions);
  }
}

function collectLibraryBlockNames(text: string): Set<string> {
  const names = new Set<string>();
  const tokenized = tokenize(text);
  for (let index = 0; index < tokenized.tokens.length - 1; index++) {
    const token = tokenized.tokens[index];
    const next = tokenized.tokens[index + 1];
    if (
      token?.kind === "identifier" &&
      next?.value === "(" &&
      token.value !== "definir" &&
      token.value !== "importer"
    ) {
      names.add(token.value);
    }
  }
  return names;
}

export function parseDocument(
  text: string,
  importResolver?: (path: string) => string | undefined,
  visitedImports = new Set<string>(),
  libraryMode = false,
): ParseResult {
  const tokenized = tokenize(text);
  const parser = new Parser(
    tokenized.tokens,
    tokenized.errors,
    importResolver,
    visitedImports,
    libraryMode,
  );
  const result = parser.parse();
  validateVariables(
    result.root,
    result.customDefinitions,
    result.errors,
  );
  return result;
}
