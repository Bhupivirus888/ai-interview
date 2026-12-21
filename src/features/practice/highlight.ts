/**
 * A small, dependency-free syntax highlighter for short practice snippets.
 * It is not a parser: it colours comments, strings, numbers, keywords, literals,
 * function calls and Capitalised types, which covers C-like languages, Python and SQL.
 */
export type TokenKind = "comment" | "string" | "number" | "keyword" | "literal" | "function" | "type" | "plain";
export interface Token {
  kind: TokenKind;
  text: string;
}

const KEYWORDS = new Set(
  (
    "abstract as async await break case catch class const continue def default defer del delete do elif else enum export extends " +
    "except final finally fn for from func function go if impl implements import in instanceof interface is lambda let match module mut " +
    "namespace new not or and package pass private protected pub public raise readonly return static struct super switch " +
    "this self throw throws trait try type typeof var void while with yield"
  ).split(" "),
);
/** SQL keywords, only for SQL snippets (they are common identifiers elsewhere: key, set, order…). */
const SQL_KEYWORDS = new Set(
  (
    "select insert update delete from where join inner left right full outer on group by order having limit offset into values " +
    "set create table alter drop index primary key foreign references distinct union all exists between like is not and or in as asc desc " +
    "count sum avg min max case when then else end"
  ).split(" "),
);
/** Keywords that are followed by a colon (switch labels, Python blocks). */
const COLON_KEYWORDS = new Set(["default", "case", "else", "try", "finally", "except"]);
/** Built-in type names, coloured like types. */
const PRIMITIVES = new Set("boolean string number any unknown never object int float double char long short byte bool str void".split(" "));
const LITERALS = new Set(["true", "false", "null", "undefined", "none", "nil", "nan", "infinity"]);

/** Languages where `#` starts a comment and `--` is SQL's comment. */
const HASH_COMMENT = /^(py|python|rb|ruby|sh|bash|shell|zsh|yaml|yml|r|perl|toml|dockerfile)$/i;
const SQL = /^(sql|mysql|postgres|postgresql|sqlite|plsql)$/i;

export function tokenize(code: string, lang = ""): Token[] {
  const comment = ["\\/\\/[^\\n]*", "\\/\\*[\\s\\S]*?\\*\\/"];
  if (HASH_COMMENT.test(lang)) comment.push("#[^\\n]*");
  if (SQL.test(lang)) comment.push("--[^\\n]*");
  const re = new RegExp(
    [
      `(?<comment>${comment.join("|")})`,
      "(?<string>\"(?:\\\\.|[^\"\\\\\\n])*\"|'(?:\\\\.|[^'\\\\\\n])*'|`(?:\\\\.|[^`\\\\])*`)",
      "(?<number>\\b\\d+(?:\\.\\d+)?\\b)",
      "(?<word>[A-Za-z_$][\\w$]*)",
    ].join("|"),
    "g",
  );

  const out: Token[] = [];
  let last = 0;
  for (const m of code.matchAll(re)) {
    const start = m.index ?? 0;
    if (start > last) out.push({ kind: "plain", text: code.slice(last, start) });
    const g = m.groups ?? {};
    const text = m[0];
    let kind: TokenKind = "plain";
    if (g.comment) kind = "comment";
    else if (g.string) kind = "string";
    else if (g.number) kind = "number";
    else if (g.word) {
      const lower = text.toLowerCase();
      const isSql = SQL.test(lang);
      const after = code.slice(start + text.length);
      // obj.type and { type: 1 } are property names, not keywords (but else:, default: still are).
      const isObjectKey =
        !COLON_KEYWORDS.has(text) && /[{,]\s*$/.test(code.slice(Math.max(0, start - 40), start)) && /^\s*:(?!:)/.test(after);
      const isProperty = code[start - 1] === "." || isObjectKey;
      const isCall = /^\s*\(/.test(after);
      if (LITERALS.has(lower) && (isSql || text === lower || text === "None" || text === "True" || text === "False")) kind = "literal";
      else if (isSql ? SQL_KEYWORDS.has(lower) : !isProperty && KEYWORDS.has(text) && !(text === "type" && isCall)) kind = "keyword";
      else if (isCall) kind = "function";
      else if (!isProperty && !isSql && (PRIMITIVES.has(text) || /^[A-Z][a-z]/.test(text))) kind = "type";
    }
    out.push({ kind, text });
    last = start + text.length;
  }
  if (last < code.length) out.push({ kind: "plain", text: code.slice(last) });
  return out;
}

/** Splits tokens into lines, so multi-line comments and strings keep their colour. */
export function toLines(tokens: Token[]): Token[][] {
  const lines: Token[][] = [[]];
  for (const t of tokens) {
    t.text.split("\n").forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines[lines.length - 1].push({ kind: t.kind, text: part });
    });
  }
  return lines;
}

const EXT: Record<string, string> = {
  javascript: "js", js: "js", jsx: "jsx", typescript: "ts", ts: "ts", tsx: "tsx", python: "py", py: "py",
  java: "java", c: "c", cpp: "cpp", "c++": "cpp", csharp: "cs", cs: "cs", go: "go", rust: "rs", ruby: "rb",
  php: "php", kotlin: "kt", swift: "swift", sql: "sql", bash: "sh", sh: "sh", html: "html", css: "css", json: "json",
};

export function fileNameFor(lang: string): string {
  const ext = EXT[lang.toLowerCase()];
  return ext ? `snippet.${ext}` : "snippet";
}
