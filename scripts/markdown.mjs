// Markdown, the subset our docs use: headings, paragraphs, lists, tables, fenced code, inline code, bold, italics and links.
// Shared by build-site.mjs and build-jellybean.mjs. No dependencies.
/* ── Markdown, the subset our docs use ──────────────────────────────────────────────────────────── */
export const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const slug = s => s.toLowerCase().replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const inline = s => esc(s)
  .replace(/`([^`]+)`/g, "<code>$1</code>")
  .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
  .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, h) => `<a href="${h.replace(/^(\.\.\/)*components\/(\w+)\/README\.md$/, "$2.html").replace(/^(\w[\w-]*)\.md$/, "$1.html")}">${t}</a>`);

export function markdown(src) {
  const fm = {};
  src = src.replace(/^---\n([\s\S]*?)\n---\n/, (_, b) => { for (const l of b.split("\n")) { const m = l.match(/^(\w+):\s*(.*)$/); if (m) fm[m[1]] = m[2]; } return ""; });
  const lines = src.split("\n"), out = [], toc = [];
  let title = "";
  for (let i = 0; i < lines.length;) {
    const l = lines[i];
    if (l.startsWith("```")) {
      const lang = l.slice(3).trim(), code = [];
      while (++i < lines.length && !lines[i].startsWith("```")) code.push(lines[i]);
      i++;
      out.push(`<div class="code"><button class="code-copy" type="button">Copy</button><pre${lang ? ` data-lang="${lang}"` : ""}><code>${esc(code.join("\n"))}</code></pre></div>`);
    } else if (/^#{1,6} /.test(l)) {   // a deeper heading than the subset knew would stop the paragraph loop from advancing
      const n = l.match(/^#+/)[0].length, text = l.slice(n + 1).trim(), id = slug(text);
      if (n === 1) title = text;
      else { out.push(`<h${n} id="${id}">${inline(text)}</h${n}>`); if (n === 2) toc.push({ id, text }); }
      i++;
    } else if (l.startsWith("|")) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith("|")) rows.push(lines[i++].replace(/^\||\|$/g, "").split("|").map(c => c.trim()));
      const [head, , ...body] = rows;
      out.push(`<div class="table"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
    } else if (/^(- |\d+\. )/.test(l)) {
      const ordered = /^\d/.test(l), items = [];
      while (i < lines.length && /^(- |\d+\. |  \S)/.test(lines[i])) {
        if (/^  \S/.test(lines[i])) items[items.length - 1] += " " + lines[i].trim();
        else items.push(lines[i].replace(/^(- |\d+\. )/, ""));
        i++;
      }
      const tag = ordered ? "ol" : "ul";
      out.push(`<${tag}>${items.map(t => `<li>${inline(t)}</li>`).join("")}</${tag}>`);
    } else if (l.trim() === "") i++;
    else {
      const para = [];
      while (i < lines.length && lines[i].trim() && !/^(#|```|\||- |\d+\. )/.test(lines[i])) para.push(lines[i++]);
      out.push(`<p>${inline(para.join(" "))}</p>`);
    }
  }
  return { fm, title, html: out.join("\n"), toc };
}

