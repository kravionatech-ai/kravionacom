// Keep the published route stable while client name and screenshot rights are unconfirmed.
export function publicProject(record) {
  if (!record || record.slug !== "alokworld-community-directory") return record;
  return {
    slug: record.slug,
    title: "Community directory and matrimonial platform",
    category: "Community Directory",
    description:
      "A Hindi-language community directory and matrimonial web platform organizing member profiles, history, and editorial content into clear sections.",
    overview:
      "Built as a structured multi-section community portal, this platform brings organizational history, member directories, notable profiles, community gallery updates, and matrimonial listings together inside a unified architecture designed for everyday non-technical readers and moderators.",
    challenge:
      "A visitor looking for a member needs a short route to the directory, while someone reading the history of the organisation or reviewing matrimonial profiles expects a distinct navigation flow. Combining archival reference articles, searchable member records, and moderation tools on one slow or cluttered template frequently confuses mobile visitors and fragments internal links.",
    solution:
      "The engineering architecture separates reference material, community directory lookups, and matrimonial sections into predictable routes with clean server-side rendering, Hindi-first readability, and structured navigation. An integrated administration area lets approved community editors publish stories, curate directory updates, and review submissions safely without editing source code or breaking URL structure.",
    techStack: Array.isArray(record.techStack) && record.techStack.length
      ? record.techStack
      : ["Next.js", "React.js", "Node.js", "MongoDB", "Tailwind CSS"],
    results: [
      "Hindi-language navigation and readable typography",
      "Clear separation of directory, history, and matrimonial sections",
      "Role-aware content administration panel for community editors",
      "Structured server-rendered routes for predictable discovery",
    ],
  };
}
