import { getCollection } from "astro:content";

export type TaggedCollection = "blog" | "reading";

export function tagToSlug(tag: string): string {
  return tag.toLowerCase().replace(/\s+/g, "-");
}

export async function getAllTags(collection: TaggedCollection = "blog") {
  const entries = await getCollection(collection);
  const tagSet = new Set<string>();

  for (const entry of entries) {
    for (const tag of entry.data.tags) {
      tagSet.add(tag);
    }
  }

  const tags = Array.from(tagSet).sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase())
  );

  const slugToName = new Map<string, string>();
  for (const tag of tags) {
    slugToName.set(tagToSlug(tag), tag);
  }

  return { tags, slugToName };
}
