export function getFieldValue(value: unknown, name: string): unknown {
  return name.split(".").reduce<unknown>((current, key) => {
    if (typeof current !== "object" || current === null) return undefined;
    return Reflect.get(current, key);
  }, value);
}

export function setFieldValue<T extends object>(value: T, name: string, nextValue: unknown): T {
  const path = name.split(".");

  // Rebuild only the branch being changed so React sees a new reference without mutating form state.
  function update(current: unknown, index: number): unknown {
    const key = path[index];
    const copy = Array.isArray(current)
      ? [...current]
      : typeof current === "object" && current !== null
        ? { ...current }
        : /^\d+$/.test(key)
          ? []
          : {};
    const previous =
      typeof current === "object" && current !== null ? Reflect.get(current, key) : undefined;
    Reflect.set(copy, key, index === path.length - 1 ? nextValue : update(previous, index + 1));
    return copy;
  }

  return update(value, 0) as T;
}

export function reindexFields<T>(fields: Record<string, T>, name: string, removed: number) {
  const prefix = `${name}.`;
  // Flat field metadata uses array indexes in its keys, so later rows must shift with the values.
  return Object.fromEntries(
    Object.entries(fields).flatMap(([path, value]) => {
      if (!path.startsWith(prefix)) return [[path, value]];
      const parts = path.slice(prefix.length).split(".");
      if (!/^\d+$/.test(parts[0])) return [[path, value]];
      const index = Number(parts[0]);
      if (index === removed) return [];
      if (index > removed) parts[0] = String(index - 1);
      return [[prefix + parts.join("."), value]];
    })
  );
}

export function removeRowMetadata<T extends object>(metadata: T, name: string, index: number): T {
  const rowMetadata = getFieldValue(metadata, name);
  if (typeof rowMetadata !== "object" || rowMetadata === null) return metadata;

  // Form libraries may represent row metadata as arrays or numerically keyed objects.
  if (Array.isArray(rowMetadata)) {
    const next = [...rowMetadata];
    next.splice(index, 1);
    return setFieldValue(metadata, name, next);
  }

  const next = reindexFields(
    Object.fromEntries(
      Object.entries(rowMetadata).map(([key, value]) => [`${name}.${key}`, value])
    ),
    name,
    index
  );
  return setFieldValue(
    metadata,
    name,
    Object.fromEntries(
      Object.entries(next).map(([key, value]) => [key.slice(name.length + 1), value])
    )
  );
}

export function removeRowValue<T extends object>(values: T, name: string, index: number): T {
  const rows = getFieldValue(values, name);
  if (!Array.isArray(rows) || !Number.isInteger(index) || index < 0 || index >= rows.length) {
    throw new Error(`Cannot remove row ${index} from ${name}`);
  }

  const next = [...rows];
  next.splice(index, 1);
  return setFieldValue(values, name, next);
}
