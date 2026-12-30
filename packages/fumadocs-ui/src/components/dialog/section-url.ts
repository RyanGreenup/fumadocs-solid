/** The URL of a search hit, with the hash of its section when it has one. */
export function sectionUrl(hit: { url: string; section_id?: string }): string {
  return hit.section_id === undefined || hit.section_id === ""
    ? hit.url
    : `${hit.url}#${hit.section_id}`;
}
