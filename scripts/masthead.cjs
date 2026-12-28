"use strict";

// Refresh only CM-rendered chrome. Preserve the source-generated pages,
// account and analytics hooks, delivery metadata and CMS-managed channels.
const primary = [
  ["/portfolio", "Projects", "프로젝트", ["portfolio", "style"]],
  ["/services", "Services", "서비스", ["services", "industries", "area", "process", "estimate"]],
  ["/branding", "Branding", "브랜딩 · 마케팅", ["branding"]],
  ["/about", "Studio", "스튜디오", ["about", "team"]],
  ["/journal/", "Journal", "저널", ["journal"]]
];
const more = [
  ["/meeting", "미팅 자료실", "Meeting Room"],
  ["/join", "소식 받기", "Newsletter"]
];
const wordmark = '<a href="/" class="logo" aria-label="코어무드 홈으로"><img src="/assets/studio/coremood.svg" width="248" height="36" alt="COREMOOD"></a>';
const markLogo = (s) => s.replace(/<a href="\/" class="logo"[^>]*>.*?<\/a>/, wordmark);

function refreshLegacy(html) {
  const page = (html.match(/<body\b[^>]*\bdata-page="([\w-]+)"/) || [])[1];
  const menu = primary.map(([href, name, label, active]) =>
    `<a href="${href}" title="${label}"${active.includes(page) ? ' aria-current="page"' : ""}>${name}</a>`
  ).join("");
  return html.replace(/<!--@header-->[\s\S]*?<!--\/@header-->/, part => {
    const header = markLogo(part)
      .replace(/(<nav class="nav"[^>]*>).*?(<\/nav>)/, `$1${menu}$2`)
      .replace(/(class="hdr__cta"[^>]*>)[^<]+/, "$1프로젝트 문의")
      .replace('aria-label="메뉴 열기"', 'aria-label="전체 메뉴"');
    return header.replace(/<nav class="mnav__list"[^>]*>(.*?)<\/nav>/, (_, items) => {
      // Keep newly added secondary links on subsequent CMS builds.
      const links = new Map(Array.from(items.matchAll(/<a href="([^"]+)"[^>]*>.*?<\/a>/g), m => [m[1], m[0]]));
      links.delete("/lab");
      const main = [...primary, ["/contact", "Contact", "프로젝트 문의"]]
        .map(([href, name, label]) => {
          const current = (links.get(href) || "").includes('aria-current="page"');
          links.delete(href);
          return `<a href="${href}"${current ? ' aria-current="page"' : ""}>${label}<span class="en">${name}</span></a>`;
        });
      for (const [href, label, name] of more) if (!links.has(href)) {
        links.set(href, `<a href="${href}">${label}<span class="en">${name}</span></a>`);
      }
      return `<nav class="mnav__list" aria-label="전체 메뉴"><div class="cm-keynav">${main.join("")}</div><div class="cm-more">${Array.from(links.values()).join("")}</div></nav>`;
    });
  }).replace(/<!--@footer-->[\s\S]*?<!--\/@footer-->/, part => {
    const footer = markLogo(part).replace(/(<div class="ftr__brand">[\s\S]*?<p [^>]*>)[^<]*(<\/p>)/, "$1Space Design &amp; Branding Studio$2");
    const added = [["/branding", "브랜딩 · 마케팅"], ["/meeting", "미팅 자료실"]]
      .filter(([href]) => !footer.includes(`href="${href}"`))
      .map(([href, name]) => `<li><a href="${href}">${name}</a></li>`).join("");
    return footer.replace('<li><a href="/process">', added + '<li><a href="/process">');
  });
}
module.exports = {refreshLegacy};
