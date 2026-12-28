import {
  parseDocument,
  type AstArray,
  type AstBlock,
  type AstDefinition,
  type AstExpression,
  type AstValue,
} from "./parser.js";

export interface CalculationResult {
  nom: string;
  variables: Record<string, number | UnitValue>;
}

export interface CustomResult {
  nom: string;
  variables: Record<string, RuntimeValue>;
}

export interface VerificationResult {
  ok: boolean;
  message: string;
}

export interface ExecutionReport {
  calculations: CalculationResult[];
  customResults: CustomResult[];
  verifications: VerificationResult[];
  outputs: string[];
}

export interface UnitValue {
  value: number;
  unit: string;
}

export type RuntimeValue =
  | number
  | string
  | boolean
  | UnitValue
  | RuntimeValue[]
  | null;

function isUnit(value: RuntimeValue): value is UnitValue {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    "unit" in value &&
    "value" in value
  );
}

function asNumber(value: RuntimeValue, variable: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`La variable '${variable}' doit être un nombre fini.`);
  }
  return value;
}

function evaluateExpression(
  expression: AstExpression,
  environment: Map<string, RuntimeValue>,
): RuntimeValue {
  const left = evaluateValue(expression.left, environment);
  const right =
    expression.right === undefined
      ? undefined
      : evaluateValue(expression.right, environment);

  switch (expression.operator) {
    case "+":
    case "-": {
      if (right !== undefined && isUnit(left) && isUnit(right)) {
        if (left.unit !== right.unit) {
          throw new Error(`Incohérence d'unités '${left.unit}' et '${right.unit}'.`);
        }
        return {
          value:
            expression.operator === "+"
              ? left.value + right.value
              : left.value - right.value,
          unit: left.unit,
        };
      }
      const a = asNumber(left, "opérande gauche");
      const b = asNumber(right ?? null, "opérande droite");
      return expression.operator === "+" ? a + b : a - b;
    }
    case "*":
      return asNumber(left, "opérande gauche") * asNumber(right ?? null, "opérande droite");
    case "/": {
      const divisor = asNumber(right ?? null, "diviseur");
      if (divisor === 0) {
        throw new Error("Division par zéro.");
      }
      return asNumber(left, "divérande") / divisor;
    }
    case "~/": {
      const divisor = asNumber(right ?? null, "diviseur");
      if (divisor === 0) {
        throw new Error("Division entière par zéro.");
      }
      return Math.trunc(asNumber(left, "divérande") / divisor);
    }
    case "%": {
      const divisor = asNumber(right ?? null, "diviseur");
      if (divisor === 0) {
        throw new Error("Modulo par zéro.");
      }
      return asNumber(left, "divérande") % divisor;
    }
    case "==":
      return left === right;
    case "!=":
      return left !== right;
    case "<":
      return asNumber(left, "opérande gauche") < asNumber(right ?? null, "opérande droite");
    case "<=":
      return asNumber(left, "opérande gauche") <= asNumber(right ?? null, "opérande droite");
    case ">":
      return asNumber(left, "opérande gauche") > asNumber(right ?? null, "opérande droite");
    case ">=":
      return asNumber(left, "opérande gauche") >= asNumber(right ?? null, "opérande droite");
    case "&&":
      return Boolean(left) && Boolean(right);
    case "||":
      return Boolean(left) || Boolean(right);
    default:
      throw new Error(`Opérateur '${expression.operator}' non pris en charge.`);
  }
}

function interpolate(text: string, environment: Map<string, RuntimeValue>): string {
  return text.replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (_match, name: string) => {
    const value = environment.get(name);
    if (value === undefined) {
      throw new Error(`Variable non définie '$${name}'.`);
    }
    return String(value);
  });
}

function evaluateValue(
  value: AstValue,
  environment: Map<string, RuntimeValue>,
): RuntimeValue {
  if (
    typeof value === "number" ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return typeof value === "string" ? interpolate(value, environment) : value;
  }
  if (value.kind === "identifier") {
    const resolved = environment.get(value.name);
    if (resolved === undefined) {
      throw new Error(`Variable non définie '${value.name}'.`);
    }
    return resolved;
  }
  if (value.kind === "interpolation") {
    const resolved = environment.get(value.name);
    if (resolved === undefined) {
      throw new Error(`Variable non définie '$${value.name}'.`);
    }
    return resolved;
  }
  if (value.kind === "expression") {
    return evaluateExpression(value, environment);
  }
  if (value.kind === "unit") {
    return { value: value.value, unit: value.unit };
  }
  if (value.kind === "array") {
    return value.values.map((item) => evaluateValue(item, environment));
  }
  return null;
}

function collectBlocks(blocks: AstBlock[]): AstBlock[] {
  const result: AstBlock[] = [];
  const visit = (block: AstBlock): void => {
    result.push(block);
    for (const value of block.properties.values()) {
      if (typeof value === "object" && value !== null && value.kind === "block") {
        visit(value);
      } else if (typeof value === "object" && value !== null && value.kind === "array") {
        if (block.name === "Si" || block.name === "Repeter") {
          continue;
        }
        for (const item of value.values) {
          if (typeof item === "object" && item !== null && item.kind === "block") {
            visit(item);
          }
        }
      }
    }
  };
  blocks.forEach(visit);
  return result;
}

function executeCalcul(
  block: AstBlock,
  environment: Map<string, RuntimeValue>,
): CalculationResult {
  const variables: Record<string, number | UnitValue> = {};
  for (const [name, value] of block.properties) {
    const resolved = evaluateValue(value, environment);
    if (typeof resolved !== "number" && !isUnit(resolved)) {
      throw new Error(`La variable '${name}' du bloc Calcul doit être un nombre ou une unité.`);
    }

    environment.set(name, resolved);
    variables[name] = resolved;
  }
  return {
    nom: block.properties.get("nom")?.toString() ?? "Calcul",
    variables,
  };
}

function executeCustom(
  block: AstBlock,
  definition: AstDefinition,
  environment: Map<string, RuntimeValue>,
): CustomResult {
  const local = new Map(environment);
  for (const [name, defaultValue] of definition.parameters) {
    const supplied = block.properties.get(name);
    const value =
      supplied === undefined
        ? defaultValue === undefined
          ? undefined
          : evaluateValue(defaultValue, local)
        : evaluateValue(supplied, environment);
    if (value === undefined) {
      throw new Error(`Le bloc '${block.name}' nécessite le paramètre '${name}'.`);
    }
    local.set(name, value);
  }

  const variables: Record<string, RuntimeValue> = {};
  for (const [name, value] of definition.properties) {
    const resolved = evaluateValue(value, local);
    if (
      typeof resolved !== "number" &&
      typeof resolved !== "string" &&
      typeof resolved !== "boolean" &&
      !isUnit(resolved) &&
      !Array.isArray(resolved)
    ) {
      throw new Error(`La sortie '${name}' du bloc '${block.name}' est invalide.`);
    }
    local.set(name, resolved);
    environment.set(name, resolved);
    variables[name] = resolved;
  }

  return { nom: block.name, variables };
}

function executeVerification(
  block: AstBlock,
  environment: Map<string, RuntimeValue>,
): VerificationResult {
  const rule = block.properties.get("regle");
  if (rule === undefined) {
    throw new Error("Le bloc Verification nécessite une propriété 'regle'.");
  }
  const ok = Boolean(evaluateValue(rule, environment));
  const messageKey = ok ? "message_ok" : "message_erreur";
  const messageValue = block.properties.get(messageKey);
  const message =
    messageValue === undefined
      ? ok
        ? "Vérification réussie."
        : "Vérification échouée."
      : interpolate(String(messageValue), environment);
  return { ok, message };
}

function executeAfficher(
  block: AstBlock,
  environment: Map<string, RuntimeValue>,
): string {
  const value = block.properties.get("valeur");
  const text = block.properties.get("texte");
  if (value === undefined && text === undefined) {
    throw new Error("Le bloc Afficher nécessite 'valeur' ou 'texte'.");
  }
  const resolved =
    value !== undefined
      ? evaluateValue(value, environment)
      : evaluateValue(text as AstValue, environment);
  return String(resolved);
}

function executeControl(
  block: AstBlock,
  environment: Map<string, RuntimeValue>,
  report: ExecutionReport,
  definitions: Map<string, AstDefinition>,
): void {
  if (block.name === "Si") {
    const condition = block.properties.get("condition");
    if (condition === undefined) {
      throw new Error("Le bloc Si nécessite une condition.");
    }
    const branchName = Boolean(evaluateValue(condition, environment)) ? "alors" : "sinon";
    const branch = block.properties.get(branchName);
    if (branch && typeof branch === "object" && branch.kind === "array") {
      executeArray(branch, environment, report, definitions);
    }
  }
  if (block.name === "Repeter") {
    const countValue = block.properties.get("nombre");
    const count = countValue === undefined ? 0 : asNumber(evaluateValue(countValue, environment), "nombre");
    const body = block.properties.get("faire");
    if (body && typeof body === "object" && body.kind === "array") {
      for (let index = 0; index < count; index++) {
        executeArray(body, environment, report, definitions);
      }
    }
  }
}

function executeArray(
  array: AstArray,
  environment: Map<string, RuntimeValue>,
  report: ExecutionReport,
  definitions: Map<string, AstDefinition>,
): void {
  for (const value of array.values) {
    if (typeof value === "object" && value !== null && value.kind === "block") {
      if (value.name === "Calcul") {
        report.calculations.push(executeCalcul(value, environment));
      } else if (value.name === "Verification") {
        report.verifications.push(executeVerification(value, environment));
      } else if (value.name === "Afficher") {
        report.outputs.push(executeAfficher(value, environment));
      } else if (value.name === "Si" || value.name === "Repeter") {
        executeControl(value, environment, report, definitions);
      } else {
        const definition = definitions.get(value.name);
        if (definition !== undefined) {
          report.customResults.push(
            executeCustom(value, definition, environment),
          );
        }
      }
    }
  }
}

export function executeDocument(
  text: string,
  importResolver?: (path: string) => string | undefined,
): ExecutionReport {
  const parsed = parseDocument(text, importResolver);
  if (parsed.errors.length > 0) {
    const details = parsed.errors.map((error) => error.message).join("; ");
    throw new Error(
      `Exécution bloquée : ${parsed.errors.length} erreur(s) syntaxique(s). ${details}`,
    );
  }

  const blocks = collectBlocks(parsed.root);
  const environment = new Map<string, RuntimeValue>();
  const calculations: CalculationResult[] = [];
  const customResults: CustomResult[] = [];
  const verifications: VerificationResult[] = [];
  const outputs: string[] = [];

  for (const block of blocks) {
    if (block.name === "Calcul") {
      calculations.push(executeCalcul(block, environment));
    } else {
      const definition = parsed.customDefinitions.get(block.name);
      if (definition !== undefined) {
        customResults.push(executeCustom(block, definition, environment));
      }
    }
  }

  const report: ExecutionReport = {
    calculations,
    customResults,
    verifications,
    outputs,
  };

  for (const block of blocks) {
    if (block.name === "Verification") {
      verifications.push(executeVerification(block, environment));
    } else if (block.name === "Afficher") {
      outputs.push(executeAfficher(block, environment));
    } else if (block.name === "Si" || block.name === "Repeter") {
      executeControl(block, environment, report, parsed.customDefinitions);
    } else if (block.name === "Verrou") {
      const sortie = block.properties.get("sortie");
      if (typeof sortie === "string") {
        outputs.push(interpolate(sortie, environment));
      }
    }
  }

  return report;
}

export function executeCalculs(
  text: string,
  importResolver?: (path: string) => string | undefined,
): CalculationResult[] {
  return executeDocument(text, importResolver).calculations;
}
