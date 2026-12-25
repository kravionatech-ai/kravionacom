// Keep the published route stable while client name and screenshot rights are unconfirmed.
export function publicProject(record) {
  if (!record || record.slug !== "alokworld-community-directory") return record;
  return {
    slug: record.slug,
    title: "Community directory and matrimonial platform",
    category: "Community Directory",
    description:
      "A Hindi-language community directory and matrimonial web platform organizing member profiles, history, and editorial content into clear sections.",
    challenge: "A visitor looking for a member needs a short route to the directory. Someone reading the history of the organisation needs a different path through the same site.",
    solution: "The site separates reference material from directory and matrimonial sections. An administration area lets editors manage the website content.",
    results: ["Hindi-language navigation", "Separate directory and matrimonial sections", "Content administration"],
  };
}
