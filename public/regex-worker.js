// Run user-supplied patterns off the UI thread. The caller terminates slow jobs.
self.onmessage = ({ data: { pattern, flags, text } }) => {
  try {
    const regex = new RegExp(pattern, flags);
    const rows = [];
    const matches = regex.global ? text.matchAll(regex) : [regex.exec(text)];
    for (const match of matches) {
      if (!match) break;
      if (rows.length === 500) {
        self.postMessage({ rows, more: true });
        return;
      }
      const groups = match
        .slice(1, 21)
        .map(
          (part, index) =>
            "$" +
            (index + 1) +
            " = " +
            (part === undefined ? "未匹配" : JSON.stringify(part.slice(0, 150))),
        );
      for (const [name, part] of Object.entries(match.groups ?? {}).slice(0, 20)) {
        groups.push(
          name + " = " + (part === undefined ? "未匹配" : JSON.stringify(part.slice(0, 150))),
        );
      }
      rows.push({ start: match.index, end: match.index + match[0].length, groups });
    }
    self.postMessage({ rows });
  } catch (error) {
    self.postMessage({ error: "正则表达式无效。" + error.message.slice(-180) });
  }
};
