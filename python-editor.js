const CDN = "https://cdn.jsdelivr.net/npm/codemirror@5.65.21/";
const keywords = ("and as assert async await break case class continue def del elif else except False finally for from global if import in is lambda match None nonlocal not or pass raise return True try while with yield abs all any bool dict enumerate filter float input int len list map max min open print range round set sorted str sum tuple type zip").split(" ");
let editorAssets;

function addStylesheet(path) {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.crossOrigin = "anonymous";
  link.href = CDN + path;
  document.head.append(link);
}

function addScript(path) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.crossOrigin = "anonymous";
    script.onload = resolve;
    script.onerror = reject;
    script.src = CDN + path;
    document.head.append(script);
  });
}

export function loadPythonEditor() {
  if (!editorAssets) {
    ["lib/codemirror.min.css", "theme/material-darker.min.css", "addon/hint/show-hint.min.css"].forEach(addStylesheet);
    editorAssets = addScript("lib/codemirror.min.js")
      .then(() => Promise.all([addScript("mode/python/python.min.js"), addScript("addon/hint/show-hint.min.js")]))
      .then(() => window.CodeMirror)
      .catch(() => null);
  }
  return editorAssets;
}

export function suggestPython(editor) {
  editor.showHint({
    completeSingle: false,
    hint(cm) {
      const cursor = cm.getCursor();
      const line = cm.getLine(cursor.line);
      const token = cm.getTokenAt(cursor);
      const position = ch => ({ line: cursor.line, ch });
      if (token.type === "comment" || token.type === "string") return { list: [], from: cursor, to: cursor };
      const prefix = line.slice(0, cursor.ch).match(/[\p{L}_][\p{L}\p{N}_]*$/u)?.[0] ?? "";
      const suffix = line.slice(cursor.ch).match(/^[\p{L}\p{N}_]*/u)[0];
      const words = cm.getValue().match(/[\p{L}_][\p{L}\p{N}_]*/gu) ?? [];
      const list = [...new Set([...keywords, ...words])]
        .filter(word => word.startsWith(prefix) && word !== prefix + suffix)
        .sort()
        .slice(0, 40);
      return { list, from: position(cursor.ch - prefix.length), to: position(cursor.ch + suffix.length) };
    },
  });
}
