import en from "#src/infrastructure/locales/en.json" with { type: "json" };

const SERVICE_NAME = "Manage inquest legal aid";

function resolve(key: string): string {
  const value = key
    .split(".")
    .reduce<unknown>(
      (node, segment) =>
        typeof node === "object" && node !== null
          ? (node as Record<string, unknown>)[segment]
          : undefined,
      en,
    );

  if (typeof value !== "string") {
    throw new Error(`Missing en.json copy for key "${key}"`);
  }
  return value;
}

/** Reads copy from en.json and fills `{placeholder}` values. */
export function copy(
  key: string,
  values: Record<string, string | number> = {},
): string {
  return resolve(key).replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    name in values ? String(values[name]) : placeholder,
  );
}

/** Escapes copy so it can be embedded in a RegExp. */
export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Lazy view of an en.json branch: `copyGroup("pages.x.labels").CODE` reads
 * the key when accessed, so a missing key fails only the test that uses it.
 * Messages with `{placeholders}` must go through `copy()` with values instead.
 */
export function copyGroup(prefix: string): Record<string, string> {
  return new Proxy(
    {},
    {
      get: (_target, key) =>
        typeof key === "string" ? copy(`${prefix}.${key}`) : undefined,
    },
  ) as Record<string, string>;
}

/** Accessible name of the cookie banner region, which quotes the lower-cased service name. */
export function cookieBannerTitle(): string {
  return copy("components.cookieBanner.title", {
    serviceName: SERVICE_NAME.toLowerCase(),
  });
}

/** Text of the success banner shown after saving cookie preferences. */
export function cookiePreferencesSetText(): string {
  return copy("pages.cookies.preferencesSet", {
    goBackLink: copy("pages.cookies.goBackLink"),
  });
}

/** Label for an API code, read from `common.codes.<group>.<CODE>`. */
export function codeLabel(group: string, code: string): string {
  return copy(`common.codes.${group}.${code}`);
}
