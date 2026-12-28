import { getTranslation } from "../../context/LanguageContext.js";
import React from "react";
import { CalendarDays, Clock3, Sparkles, Wrench } from "lucide-react";
import changelog from "../../../CHANGELOG.md?raw";
import { useLanguage } from "../../context/LanguageContext.js";

interface ReleaseSection {
  title: string;
  items: string[];
}

interface ReleaseNote {
  title: string;
  date: string;
  sections: ReleaseSection[];
}

function localizedText(value: string, isArabic: boolean): string {
  const [arabic, english] = value.split(" || ");
  return (isArabic ? arabic : english || arabic)
    .replace(/^\*\*[^*]+\*\*\s*/, "")
    .trim();
}

function parseReleaseNotes(markdown: string): ReleaseNote[] {
  const releases: ReleaseNote[] = [];
  let release: ReleaseNote | null = null;
  let section: ReleaseSection | null = null;
  let inCodeBlock = false;

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    if (line.startsWith("## ")) {
      if (release) releases.push(release);
      const title = line.slice(3).trim();
      if (/^(قالب|template)/i.test(title)) {
        release = null;
        section = null;
        continue;
      }
      release = { title, date: "", sections: [] };
      section = null;
      continue;
    }

    if (!release) continue;

    const dateMatch = /^\*\*(?:التاريخ|تاريخ الإصدار|تاريخ التحديث):\*\*\s*(.+)$/i.exec(
      line,
    );
    if (dateMatch) {
      release.date = dateMatch[1];
      continue;
    }

    if (line.startsWith("### ")) {
      section = {
        title: line.slice(4).trim(),
        items: [],
      };
      release.sections.push(section);
      continue;
    }

    if (line.startsWith("- ") && section) {
      const item = line.slice(2).trim();
      section.items.push(item.startsWith("AR: ") ? item.slice(4) : item);
      continue;
    }

    if (line.startsWith("EN: ") && section?.items.length) {
      const lastIndex = section.items.length - 1;
      section.items[lastIndex] += ` || ${line.slice(4).trim()}`;
    }
  }

  if (release) releases.push(release);
  return releases;
}

const releaseNotes = parseReleaseNotes(changelog);

export const WhatsNewPage: React.FC = () => {
  const { language, isRtl } = useLanguage();
  const isArabic = language === "ar";

  return (
    <section
      className="mx-auto max-w-4xl space-y-6"
      dir={isRtl ? "rtl" : "ltr"}
    >
      <header className="rounded-3xl border border-cyan-200 bg-gradient-to-br from-cyan-50 to-white p-6 dark:border-cyan-900/70 dark:from-cyan-950/40 dark:to-slate-900 sm:p-8">
        <div className="flex items-center gap-3 text-cyan-700 dark:text-cyan-300">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-100 dark:bg-cyan-900/60">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider">
            IQRA HR
          </span>
        </div>
        <h1 className="mt-4 text-2xl font-bold sm:text-3xl">
          {getTranslation("ui.inline.what_s_new", isArabic ? "ar" : "en")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
          {getTranslation("ui.inline.discover_the_latest_features_improvements_and_fi", isArabic ? "ar" : "en")}
        </p>
      </header>

      <div className="space-y-5">
        {releaseNotes.map((release, releaseIndex) => {
          const isUpcoming = /القادم|upcoming/i.test(release.title);
          return (
            <article
              key={`${release.title}-${release.date}`}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold">
                    {localizedText(release.title, isArabic)}
                  </h2>
                  {releaseIndex === 0 && !isUpcoming && (
                    <span className="rounded-full bg-cyan-100 px-2.5 py-1 text-[10px] font-bold text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200">
                      {getTranslation("ui.inline.latest", isArabic ? "ar" : "en")}
                    </span>
                  )}
                  {isUpcoming && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                      {getTranslation("ui.inline.coming_soon", isArabic ? "ar" : "en")}
                    </span>
                  )}
                </div>
                {release.date && (
                  <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {isUpcoming ? (
                      <Clock3 className="h-3.5 w-3.5" />
                    ) : (
                      <CalendarDays className="h-3.5 w-3.5" />
                    )}
                    {localizedText(release.date, isArabic)}
                  </span>
                )}
              </div>

              <div className="space-y-5 p-5 sm:p-6">
                {release.sections.map((itemSection) => {
                  const sectionTitle = localizedText(
                    itemSection.title,
                    isArabic,
                  );
                  const isNew = /جديد|new/i.test(itemSection.title);
                  return (
                    <section key={itemSection.title}>
                      <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200">
                        {isNew ? (
                          <Sparkles className="h-4 w-4 text-cyan-500" />
                        ) : (
                          <Wrench className="h-4 w-4 text-emerald-500" />
                        )}
                        {sectionTitle}
                      </h3>
                      <ul className="space-y-2.5">
                        {itemSection.items.map((item, itemIndex) => (
                          <li
                            key={`${itemSection.title}-${itemIndex}`}
                            className="flex gap-3 text-sm leading-6 text-slate-600 dark:text-slate-300"
                          >
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
                            <span>{localizedText(item, isArabic)}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
