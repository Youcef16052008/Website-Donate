import { and, sql, type AnyColumn, type SQL } from "drizzle-orm";

/**
 * People spell Arabic names loosely: "امينة" for "أمينة", "على" for "علي".
 * Both the stored name and the search are folded to the same plain letters,
 * and short vowels are dropped, before they are compared.
 */
const FROM = "أإآٱىةؤئًٌٍَُِّْـ";
const TO = "ااااي\u0647وي";

export function fold(text: string): string {
  return Array.from(text.toLowerCase())
    .map((character) => {
      const index = FROM.indexOf(character);
      return index === -1 ? character : (TO[index] ?? "");
    })
    .join("");
}

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (character) => `\\${character}`);

/** Matches when every word of the search appears somewhere in the column. */
export function matchesWords(column: AnyColumn, query: string): SQL | undefined {
  const words = fold(query).split(/\s+/).filter(Boolean).slice(0, 6);
  return and(
    ...words.map((word) => sql`translate(lower(${column}), ${FROM}, ${TO}) like ${`%${escapeLike(word)}%`}`),
  );
}

export function contains(column: AnyColumn, text: string): SQL {
  return sql`${column} ilike ${`%${escapeLike(text)}%`}`;
}
