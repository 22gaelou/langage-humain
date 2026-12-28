import * as vscode from "vscode";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { analyze } from "./lexer.js";
import { parseDocument } from "./parser.js";
import { executeDocument } from "./runner.js";
import {
  buildIllustrationHtml,
  validateIllustrationAnswer,
} from "./illustration.js";
import {
  BLOCK_PROPERTIES,
  getCoreBlockNames,
  getCycle1BlockNames,
  getIllustrationBlockNames,
  getKeywordDocumentation,
} from "./documentation.js";

const LANGUAGE_ID = "langage-humain";
const COMMAND_ID = "langageHumain.executer";

function updateDiagnostics(
  document: vscode.TextDocument,
  collection: vscode.DiagnosticCollection,
  importResolver: (path: string) => string | undefined,
): void {
  if (document.languageId !== LANGUAGE_ID) {
    return;
  }

  const text = document.getText();
  const libraryMode = document.uri.fsPath.includes(`${sep}stdlib${sep}`);
  const parserErrors = parseDocument(
    text,
    importResolver,
    new Set<string>(),
    libraryMode,
  ).errors;
  const diagnostics = [
    ...analyze(text, importResolver, libraryMode),
    ...parserErrors,
  ].map(
    (error) =>
      new vscode.Diagnostic(
        new vscode.Range(error.line, error.startCol, error.line, error.endCol),
        error.message,
        vscode.DiagnosticSeverity.Error,
      ),
  );
  collection.set(document.uri, diagnostics);
}

function createImportResolver(
  document: vscode.TextDocument,
  context: vscode.ExtensionContext,
): (path: string) => string | undefined {
  const roots = [
    dirname(document.uri.fsPath),
    ...(vscode.workspace.workspaceFolders?.map((folder) => folder.uri.fsPath) ?? []),
    context.extensionUri.fsPath,
  ];
  return (path: string): string | undefined => {
    for (const root of roots) {
      const candidate = resolve(root, path);
      if (existsSync(candidate)) {
        return readFileSync(candidate, "utf8");
      }

    }
    return undefined;
  };
}

function findContainingBlock(text: string, offset: number): string | undefined {
  let depth = 0;
  for (let index = offset - 1; index >= 0; index--) {
    const char = text[index];
    if (char === ")") {
      depth++;
    } else if (char === "(") {
      if (depth > 0) {
        depth--;
      } else {
        const prefix = text.slice(0, index);
        const match = prefix.match(/([A-Za-z_][A-Za-z0-9_]*)\s*$/);
        return match?.[1];
      }
    }
  }
  return undefined;
}

function customDefinitions(text: string): Map<string, string[]> {
  const definitions = new Map<string, string[]>();
  for (const match of text.matchAll(
    /\bdefinir\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/g,
  )) {
    const name = match[1];
    const parameters = match[2];
    if (name !== undefined && parameters !== undefined) {
      definitions.set(
        name,
        [...parameters.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)].map(
          (parameter) => parameter[0],
        ),
      );
    }

  }
  return definitions;
}

function showIllustrations(
  report: ReturnType<typeof executeDocument>,
): void {
  const illustrations = report.customResults.filter(
    (result) => result.nom === "Illustration",
  );
  if (illustrations.length === 0) {
    return;
  }

  const panel = vscode.window.createWebviewPanel(
    "langageHumainIllustrations",
    "Langage Humain - Illustrations",
    vscode.ViewColumn.Beside,
    {
      enableScripts: true,
    },
  );
  const nonce = `${Date.now()}${Math.random().toString(36).slice(2)}`;
  panel.webview.html = buildIllustrationHtml(illustrations, nonce);
  panel.webview.onDidReceiveMessage((message: unknown) => {
    if (
      typeof message !== "object" ||
      message === null ||
      !("type" in message) ||
      message.type !== "answer" ||
      !("illustrationIndex" in message) ||
      !("answers" in message)
    ) {
      return;
    }
    const index = Number(message.illustrationIndex);
    const result = illustrations[index];
    if (
      result === undefined ||
      typeof message.answers !== "object" ||
      message.answers === null
    ) {
      return;
    }
    const answers = Object.fromEntries(
      Object.entries(message.answers).map(([key, value]) => [
        key,
        String(value),
      ]),
    );
    const feedback = validateIllustrationAnswer(result, answers);
    void panel.webview.postMessage({
      type: "feedback",
      illustrationIndex: index,
      ok: feedback.ok,
      message: feedback.message,
    });
    if (feedback.ok) {
      void vscode.window.showInformationMessage(feedback.message);
    } else {
      void vscode.window.showWarningMessage(feedback.message);
    }
  });
}

function registerIllustrationCommand(
  context: vscode.ExtensionContext,
): void {
  context.subscriptions.push(
    vscode.commands.registerCommand("langageHumain.illustrations", async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor || editor.document.languageId !== LANGUAGE_ID) {
        await vscode.window.showWarningMessage(
          "Ouvrez un fichier .lh avant d'afficher les illustrations.",
        );
        return;
      }

      const resolver = createImportResolver(editor.document, context);
      try {
        const report = executeDocument(editor.document.getText(), resolver);
        showIllustrations(report);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Erreur d'illustration inconnue.";
        await vscode.window.showErrorMessage(message);
      }
    }),
  );
}

function registerDocumentationProviders(
  context: vscode.ExtensionContext,
): void {
  context.subscriptions.push(
    vscode.languages.registerHoverProvider(LANGUAGE_ID, {
      provideHover(document, position) {
        const range = document.getWordRangeAtPosition(
          position,
          /[A-Za-z_][A-Za-z0-9_]*/,
        );
        if (!range) {
          return undefined;
        }
        const word = document.getText(range);
        const entry = getKeywordDocumentation(word);
        if (!entry) {
          return undefined;
        }
        const markdown = new vscode.MarkdownString();
        markdown.appendMarkdown(`**${entry.label}** — ${entry.detail}\n\n`);
        markdown.appendMarkdown(entry.documentation);
        return new vscode.Hover(markdown, range);
      },
    }),
  );

  context.subscriptions.push(
    vscode.languages.registerCompletionItemProvider(
      LANGUAGE_ID,
      {
        provideCompletionItems(document, position) {
          const offset = document.offsetAt(position);
          const text = document.getText();
          const containingBlock = findContainingBlock(text, offset);
          const custom = customDefinitions(text);
          const cycle1Imported =
            /importer\s+'stdlib\/cycle1_primaire\.lh'\s*;/.test(text);
          const illustrationsImported =
            /importer\s+'stdlib\/illustrations\.lh'\s*;/.test(text);
          const blockNames = [
            ...getCoreBlockNames(),
            ...(cycle1Imported ? getCycle1BlockNames() : []),
            ...(illustrationsImported ? getIllustrationBlockNames() : []),
            ...custom.keys(),
          ];
          const names =
            containingBlock === undefined
              ? blockNames
              : [
                  ...(BLOCK_PROPERTIES[containingBlock] ??
                    custom.get(containingBlock) ??
                    []),
                ];

          return names.map((name) => {
            const item = new vscode.CompletionItem(
              name,
              containingBlock === undefined
                ? vscode.CompletionItemKind.Class
                : vscode.CompletionItemKind.Property,
            );
            const entry = getKeywordDocumentation(name);
            if (entry) {
              item.detail = entry.detail;
              item.documentation = new vscode.MarkdownString(entry.documentation);
            }
            if (containingBlock === undefined) {
              item.insertText = new vscode.SnippetString(
                `${name}(\n  $0\n), // ${name}`,
              );
            } else {
              item.insertText = new vscode.SnippetString(`${name}: $0,`);
            }
            return item;
          });
        },
      },
      " ",
      ":",
      "(",
    ),
  );
}

export function activate(context: vscode.ExtensionContext): void {
  const diagnostics = vscode.languages.createDiagnosticCollection("lh");
  const output = vscode.window.createOutputChannel("Langage Humain (.lh)");

  context.subscriptions.push(diagnostics, output);
  registerDocumentationProviders(context);
  registerIllustrationCommand(context);

  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument((document) =>
      updateDiagnostics(document, diagnostics, createImportResolver(document, context)),
    ),
    vscode.workspace.onDidChangeTextDocument((event) =>
      updateDiagnostics(
        event.document,
        diagnostics,
        createImportResolver(event.document, context),
      ),
    ),
    vscode.workspace.onDidSaveTextDocument((document) =>
      updateDiagnostics(document, diagnostics, createImportResolver(document, context)),
    ),
    vscode.workspace.onDidCloseTextDocument((document) =>
      diagnostics.delete(document.uri),
    ),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(COMMAND_ID, async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor || editor.document.languageId !== LANGUAGE_ID) {
        await vscode.window.showWarningMessage(
          "Ouvrez un fichier .lh avant d'exécuter.",
        );
        return;
      }

      const document = editor.document;
      const importResolver = createImportResolver(document, context);
      updateDiagnostics(document, diagnostics, importResolver);
      const errors = [
        ...analyze(
          document.getText(),
          importResolver,
          document.uri.fsPath.includes(`${sep}stdlib${sep}`),
        ),
        ...parseDocument(
          document.getText(),
          importResolver,
          new Set<string>(),
          document.uri.fsPath.includes(`${sep}stdlib${sep}`),
        ).errors,
      ];
      if (errors.length > 0) {
        await vscode.window.showErrorMessage(
          `Exécution bloquée : ${errors.length} erreur(s) lexicale(s).`,
        );
        return;
      }

      try {
        const report = executeDocument(document.getText(), importResolver);
        showIllustrations(report);
        output.clear();
        output.appendLine("Langage Humain (.lh) - Résultats");
        output.appendLine("");
        for (const result of report.calculations) {
          output.appendLine(`Calcul : ${result.nom}`);
          for (const [name, value] of Object.entries(result.variables)) {
            output.appendLine(`  ${name} = ${value}`);
          }
          output.appendLine("");
        }
        for (const result of report.customResults) {
          output.appendLine(`Bloc : ${result.nom}`);
          for (const [name, value] of Object.entries(result.variables)) {
            output.appendLine(`  ${name} = ${value}`);
          }
          output.appendLine("");
        }
        if (report.calculations.length === 0) {
          output.appendLine("Aucun bloc Calcul trouvé.");
        }
        for (const verification of report.verifications) {
          output.appendLine(
            verification.ok ? `✓ ${verification.message}` : `✗ ${verification.message}`,
          );
        }
        for (const line of report.outputs) {
          output.appendLine(line);
        }
        output.show(true);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Erreur d'exécution inconnue.";
        await vscode.window.showErrorMessage(message);
      }
    }),
  );

  for (const document of vscode.workspace.textDocuments) {
    updateDiagnostics(document, diagnostics, createImportResolver(document, context));
  }
}
