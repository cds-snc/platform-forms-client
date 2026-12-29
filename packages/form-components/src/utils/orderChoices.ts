import { SortOption } from "@gcforms/types";

export const orderChoices = (id: string | undefined, choices: string[], sortOrder?: string) =>
  choices
    .map((choice, index) => ({ choice, index, innerId: `${id}.${index}` }))
    .sort((a, b) => {
      if (sortOrder === SortOption.ASCENDING) return a.choice.localeCompare(b.choice);
      if (sortOrder === SortOption.DESCENDING) return b.choice.localeCompare(a.choice);
      return 0;
    });
