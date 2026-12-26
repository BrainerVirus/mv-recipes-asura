// packages/shared/dist/result.js
function ok(value) {
  return { ok: true, value };
}
function err(error) {
  return { ok: false, error };
}
function createAppError(input) {
  return {
    code: input.code,
    message: input.message,
    ...input.cause !== void 0 ? { cause: input.cause } : {},
    ...input.providerId !== void 0 ? { providerId: input.providerId } : {},
    ...input.retryable !== void 0 ? { retryable: input.retryable } : {},
    ...input.details !== void 0 ? { details: input.details } : {}
  };
}

// packages/shared/dist/object.js
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// packages/shared/dist/provider.js
import { z as z2 } from "zod";

// packages/shared/dist/content-selection.js
import { z } from "zod";

// packages/shared/dist/language-tags.js
var UNKNOWN_LANGUAGE_TAG = "und";
var MAX_LANGUAGE_TAG_LENGTH = 35;
var MAX_CONTENT_LANGUAGES = 32;
var UNKNOWN_SPELLINGS = /* @__PURE__ */ new Set(["und", "unknown"]);
var LANGUAGE_SUBTAG = /^[A-Za-z]{2,3}$/;
var SCRIPT_SUBTAG = /^[A-Za-z]{4}$/;
var REGION_SUBTAG = /^(?:[A-Za-z]{2}|[0-9]{3})$/;
var VARIANT_SUBTAG = /^(?:[A-Za-z0-9]{5,8}|[0-9][A-Za-z0-9]{3})$/;
function isVariantOrLater(parts, index) {
  return parts.slice(index).every((part) => VARIANT_SUBTAG.test(part));
}
function parseTag(value) {
  if (value.length === 0 || value.length > MAX_LANGUAGE_TAG_LENGTH)
    return void 0;
  const parts = value.split("-");
  if (parts.some((part) => part.length === 0))
    return void 0;
  const language = parts[0];
  if (language === void 0 || !LANGUAGE_SUBTAG.test(language))
    return void 0;
  let index = 1;
  let script;
  let region;
  const next = parts[index];
  if (next !== void 0 && SCRIPT_SUBTAG.test(next)) {
    script = next;
    index += 1;
  }
  const maybeRegion = parts[index];
  if (maybeRegion !== void 0 && REGION_SUBTAG.test(maybeRegion)) {
    region = maybeRegion;
    index += 1;
  }
  const variants = parts.slice(index);
  if (variants.length > 2)
    return void 0;
  if (!isVariantOrLater(parts, index))
    return void 0;
  return {
    language: language.toLowerCase(),
    ...script !== void 0 ? { script: capitalize(script) } : {},
    ...region !== void 0 ? { region: region.toUpperCase() } : {},
    variants: variants.map((variant) => variant.toLowerCase())
  };
}
function capitalize(value) {
  return `${value.slice(0, 1).toUpperCase()}${value.slice(1).toLowerCase()}`;
}
function formatTag(tag) {
  return [
    tag.language,
    ...tag.script !== void 0 ? [tag.script] : [],
    ...tag.region !== void 0 ? [tag.region] : [],
    ...tag.variants
  ].join("-");
}
function aliasFor(raw, aliases) {
  if (aliases === void 0)
    return void 0;
  const direct = aliases[raw];
  if (typeof direct === "string")
    return direct;
  const lowered = raw.toLowerCase();
  for (const [key, value] of Object.entries(aliases)) {
    if (key.toLowerCase() === lowered && typeof value === "string")
      return value;
  }
  return void 0;
}
function normalizeLanguageTag(raw, aliases) {
  if (typeof raw !== "string")
    return void 0;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_LANGUAGE_TAG_LENGTH)
    return void 0;
  if (UNKNOWN_SPELLINGS.has(trimmed.toLowerCase()))
    return UNKNOWN_LANGUAGE_TAG;
  const aliased = aliasFor(trimmed, aliases) ?? trimmed;
  const parsed = parseTag(aliased);
  return parsed === void 0 ? void 0 : formatTag(parsed);
}
function normalizeContentLanguages(raw, options = {}) {
  const max = options.max ?? MAX_CONTENT_LANGUAGES;
  const out = [];
  for (const entry of raw) {
    if (out.length >= max)
      break;
    const tag = normalizeLanguageTag(entry, options.aliases);
    if (tag === void 0 || out.includes(tag))
      continue;
    out.push(tag);
  }
  return out;
}

// packages/shared/dist/content-selection.js
var ALL_CONTENT_LANGUAGES = { kind: "all" };
var INHERIT_CONTENT_SELECTION = { kind: "inherit" };
var CONTENT_SELECTION_MESSAGE = "Content selection must be all languages or a non-empty list of language codes.";
var PROVIDER_CONTENT_SELECTION_MESSAGE = "Provider content selection must inherit, be all languages, or be a non-empty list of language codes.";
function onlyContentLanguages(raw) {
  const tags = normalizeContentLanguages(raw);
  return tags.length === 0 ? void 0 : { kind: "only", tags };
}
function parseContentSelection(raw) {
  if (typeof raw !== "object" || raw === null)
    return void 0;
  const record3 = raw;
  if (record3.kind === "all")
    return ALL_CONTENT_LANGUAGES;
  if (record3.kind !== "only" || !Array.isArray(record3.tags))
    return void 0;
  return onlyContentLanguages(record3.tags);
}
function parseProviderContentSelection(raw) {
  if (typeof raw === "object" && raw !== null && raw.kind === "inherit") {
    return INHERIT_CONTENT_SELECTION;
  }
  return parseContentSelection(raw);
}
var contentSelectionSchema = z.unknown().transform((value, context) => {
  const parsed = parseContentSelection(value);
  if (parsed === void 0) {
    context.addIssue({ code: "custom", message: CONTENT_SELECTION_MESSAGE });
    return z.NEVER;
  }
  return parsed;
});
var providerContentSelectionSchema = z.unknown().transform((value, context) => {
  const parsed = parseProviderContentSelection(value);
  if (parsed === void 0) {
    context.addIssue({ code: "custom", message: PROVIDER_CONTENT_SELECTION_MESSAGE });
    return z.NEVER;
  }
  return parsed;
});

// packages/shared/dist/provider.js
var CAPABILITY_KEYS = [
  "discovery.search",
  "discovery.advancedSearch",
  "discovery.latest",
  "discovery.popular",
  "discovery.browse",
  "metadata.details",
  "metadata.chapters",
  "metadata.pages",
  "metadata.recommendations",
  "metadata.relatedTitles",
  "metadata.tags",
  "metadata.languages",
  "auth.login",
  "auth.logout",
  "auth.library",
  "content.nsfw",
  "content.ratingFilter",
  "content.tagFilter",
  "download.chapters",
  "download.pages",
  "tracking.sync",
  "tracking.link",
  "ops.officialApi",
  "ops.scraping",
  "ops.antiBot"
];
var PERMISSION_KEYS = [
  "network.http",
  "network.websocket",
  "storage.local",
  "storage.read",
  "storage.write"
];
var CAPABILITIES_MESSAGE = "Manifest capabilities must be a non-empty object of known boolean flags.";
var LANGUAGES_MESSAGE = "Manifest languages must be a non-empty array of non-empty strings.";
var nonEmptyString = (message) => z2.string({ error: message }).refine((value) => value.trim().length > 0, { error: message });
var httpUrl = (message) => z2.url({ protocol: /^https?$/, error: message });
var optionalText = z2.unknown().transform((value) => typeof value === "string" ? value : void 0).exactOptional();
var optionalNonEmptyText = z2.unknown().transform((value) => typeof value === "string" && value.trim().length > 0 ? value : void 0).exactOptional();
var capabilityDetailSchema = z2.object({
  key: z2.enum(CAPABILITY_KEYS, { error: "Capability detail key is invalid." }),
  supported: z2.boolean({ error: "Capability detail supported must be boolean." }),
  rateLimitRpm: z2.number({ error: "Capability detail rateLimitRpm must be non-negative." }).min(0, { error: "Capability detail rateLimitRpm must be non-negative." }).exactOptional(),
  requiresAuth: z2.boolean({ error: "Capability detail requiresAuth must be boolean." }).exactOptional(),
  knownRestrictions: z2.array(nonEmptyString("Capability detail knownRestrictions must be non-empty strings."), {
    error: "Capability detail knownRestrictions must be non-empty strings."
  }).exactOptional()
}, { error: "Each capability detail must be an object." });
var providerSettingsSupportSchema = z2.object({
  regionLocales: z2.array(nonEmptyString("settingsSupport.regionLocales must be non-empty strings.")).min(1, { error: "settingsSupport.regionLocales must be a non-empty array." }).exactOptional(),
  defaultSorts: z2.array(nonEmptyString("settingsSupport.defaultSorts must be non-empty strings.")).min(1, { error: "settingsSupport.defaultSorts must be a non-empty array." }).exactOptional(),
  providerOptionKeys: z2.array(nonEmptyString("settingsSupport.providerOptionKeys must be non-empty strings.")).min(1, { error: "settingsSupport.providerOptionKeys must be a non-empty array." }).exactOptional()
}, { error: "Manifest settingsSupport must be an object." }).exactOptional();
var DOMAIN_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
function isProviderDomainPattern(value) {
  const host = value.startsWith("*.") ? value.slice(2) : value;
  return DOMAIN_PATTERN.test(host);
}
var providerDomainPatternSchema = z2.string({ error: "Manifest network.domains entries must be strings." }).trim().toLowerCase().refine(isProviderDomainPattern, {
  error: "Manifest network.domains entries must be bare hostnames or a leading wildcard such as *.example.org."
});
var providerManifestSchema = z2.object({
  id: nonEmptyString("Manifest id is required."),
  name: nonEmptyString("Manifest name is required."),
  version: nonEmptyString("Manifest version is required."),
  source: z2.object({
    url: httpUrl("Manifest source.url must be a valid http/https URL."),
    homepageUrl: httpUrl("Manifest source.homepageUrl must be a valid http/https URL.").exactOptional(),
    manifestUrl: httpUrl("Manifest source.manifestUrl must be a valid http/https URL.").exactOptional(),
    publisher: optionalNonEmptyText
  }, { error: "Manifest source.url must be a valid http/https URL." }),
  compatibility: z2.object({
    minAppVersion: optionalNonEmptyText,
    maxAppVersion: optionalNonEmptyText,
    platforms: z2.array(z2.enum(["web", "desktop", "mobile"], {
      error: "Manifest compatibility.platforms has invalid entry."
    }), { error: "Manifest compatibility.platforms must be a non-empty array." }).min(1, { error: "Manifest compatibility.platforms must be a non-empty array." })
  }, { error: "Manifest compatibility is required." }),
  network: z2.object({
    domains: z2.array(providerDomainPatternSchema, {
      error: "Manifest network.domains must be an array."
    }).min(1, { error: "Manifest network.domains must be a non-empty array." }).max(32, { error: "Manifest network.domains has too many entries." })
  }, { error: "Manifest network must be an object." }).exactOptional(),
  capabilities: z2.partialRecord(z2.enum(CAPABILITY_KEYS, { error: CAPABILITIES_MESSAGE }), z2.boolean({ error: CAPABILITIES_MESSAGE }), { error: CAPABILITIES_MESSAGE }).refine((value) => Object.keys(value).length > 0, { error: CAPABILITIES_MESSAGE }),
  capabilityDetails: z2.array(capabilityDetailSchema, { error: "Manifest capabilityDetails must be an array." }).exactOptional(),
  settingsSupport: providerSettingsSupportSchema,
  permissions: z2.array(z2.enum(PERMISSION_KEYS, { error: "Manifest permissions contains unknown permission." }), {
    error: "Manifest permissions must be a non-empty array."
  }).min(1, { error: "Manifest permissions must be a non-empty array." }),
  languages: z2.array(nonEmptyString(LANGUAGES_MESSAGE), { error: LANGUAGES_MESSAGE }).min(1, { error: LANGUAGES_MESSAGE }),
  contentFlags: z2.object({
    nsfw: z2.boolean({ error: "Manifest contentFlags.nsfw must be boolean." }),
    suggestive: z2.boolean({ error: "Manifest contentFlags.suggestive must be boolean." }),
    violence: z2.boolean({ error: "Manifest contentFlags.violence must be boolean." })
  }, { error: "Manifest contentFlags is required." }),
  description: optionalText,
  checksum: optionalNonEmptyText,
  signature: optionalNonEmptyText,
  recipe: z2.record(z2.string(), z2.unknown()).exactOptional(),
  imageReferer: z2.literal("origin").exactOptional(),
  approvedForWeb: z2.boolean().exactOptional()
}, { error: "Manifest must be an object." });
var providerSettingsSchema = z2.object({
  enabled: z2.boolean().exactOptional(),
  contentSelection: providerContentSelectionSchema.exactOptional(),
  /**
   * Legacy input only. `validateProviderSettings` reads it as an `only`
   * override and never writes it back; the stored key is `contentSelection`.
   */
  preferredLanguages: z2.array(z2.string()).exactOptional(),
  nsfwAllowed: z2.boolean().exactOptional(),
  includedTags: z2.array(z2.string()).exactOptional(),
  excludedTags: z2.array(z2.string()).exactOptional(),
  contentRatingFilters: z2.array(z2.enum(["unknown", "safe", "suggestive", "mature", "explicit"])).exactOptional(),
  regionLocale: z2.string().exactOptional(),
  authStatePlaceholder: z2.enum(["anonymous", "session", "unknown"]).exactOptional(),
  providerOptions: z2.record(z2.string(), z2.unknown()).exactOptional(),
  rateLimitOverrideRpm: z2.number().exactOptional(),
  defaultSort: z2.string().exactOptional()
});
function providerDomainsAllowHost(domains, host) {
  const normalized = host.trim().toLowerCase().replace(/\.$/, "");
  if (normalized.length === 0 || normalized.includes("/") || normalized.includes(":") || normalized.includes("@") || /\s/.test(normalized)) {
    return false;
  }
  return domains.some((pattern) => {
    if (!pattern.startsWith("*."))
      return normalized === pattern;
    const suffix = pattern.slice(1);
    return normalized.endsWith(suffix) && normalized !== suffix.slice(1);
  });
}

// packages/shared/dist/bounded-json.js
var MAX_DEPTH = 64;
function utf8ByteLength(value) {
  return new TextEncoder().encode(value).byteLength;
}
function isWhitespace(code) {
  return code === 32 || code === 9 || code === 10 || code === 13;
}
function skipWhitespace(state) {
  while (state.index < state.text.length) {
    const code = state.text.charCodeAt(state.index);
    if (!isWhitespace(code))
      return;
    state.index += 1;
  }
}
function fail(state) {
  state.failed = true;
  return void 0;
}
function isDigit(code) {
  return code >= 48 && code <= 57;
}
function hexValue(code) {
  if (code >= 48 && code <= 57)
    return code - 48;
  if (code >= 65 && code <= 70)
    return code - 65 + 10;
  if (code >= 97 && code <= 102)
    return code - 97 + 10;
  return -1;
}
function parseString(state) {
  const text = state.text;
  state.index += 1;
  const parts = [];
  let chunkStart = state.index;
  while (state.index < text.length) {
    const code = text.charCodeAt(state.index);
    if (code === 34) {
      parts.push(text.slice(chunkStart, state.index));
      state.index += 1;
      return parts.join("");
    }
    if (code === 92) {
      parts.push(text.slice(chunkStart, state.index));
      state.index += 1;
      if (state.index >= text.length)
        return fail(state);
      const escape = text.charCodeAt(state.index);
      state.index += 1;
      if (escape === 34)
        parts.push('"');
      else if (escape === 92)
        parts.push("\\");
      else if (escape === 47)
        parts.push("/");
      else if (escape === 98)
        parts.push("\b");
      else if (escape === 102)
        parts.push("\f");
      else if (escape === 110)
        parts.push("\n");
      else if (escape === 114)
        parts.push("\r");
      else if (escape === 116)
        parts.push("	");
      else if (escape === 117) {
        if (state.index + 4 > text.length)
          return fail(state);
        let unit = 0;
        for (let offset = 0; offset < 4; offset += 1) {
          const digit = hexValue(text.charCodeAt(state.index + offset));
          if (digit < 0)
            return fail(state);
          unit = unit * 16 + digit;
        }
        state.index += 4;
        parts.push(String.fromCharCode(unit));
      } else {
        return fail(state);
      }
      chunkStart = state.index;
      continue;
    }
    if (code < 32)
      return fail(state);
    state.index += 1;
  }
  return fail(state);
}
function parseNumber(state) {
  const text = state.text;
  const start = state.index;
  if (text.charCodeAt(state.index) === 45)
    state.index += 1;
  if (state.index >= text.length)
    return fail(state);
  const first = text.charCodeAt(state.index);
  if (first === 48) {
    state.index += 1;
  } else if (first >= 49 && first <= 57) {
    state.index += 1;
    while (state.index < text.length && isDigit(text.charCodeAt(state.index))) {
      state.index += 1;
    }
  } else {
    return fail(state);
  }
  if (state.index < text.length && text.charCodeAt(state.index) === 46) {
    state.index += 1;
    if (state.index >= text.length || !isDigit(text.charCodeAt(state.index))) {
      return fail(state);
    }
    while (state.index < text.length && isDigit(text.charCodeAt(state.index))) {
      state.index += 1;
    }
  }
  if (state.index < text.length) {
    const exponent = text.charCodeAt(state.index);
    if (exponent === 101 || exponent === 69) {
      state.index += 1;
      if (state.index < text.length) {
        const sign = text.charCodeAt(state.index);
        if (sign === 43 || sign === 45)
          state.index += 1;
      }
      if (state.index >= text.length || !isDigit(text.charCodeAt(state.index))) {
        return fail(state);
      }
      while (state.index < text.length && isDigit(text.charCodeAt(state.index))) {
        state.index += 1;
      }
    }
  }
  const value = Number(text.slice(start, state.index));
  return Number.isFinite(value) ? value : fail(state);
}
function parseArray(state, depth) {
  state.index += 1;
  const out = [];
  skipWhitespace(state);
  if (state.text.charCodeAt(state.index) === 93) {
    state.index += 1;
    return out;
  }
  while (!state.failed) {
    const value = parseValue(state, depth + 1);
    if (state.failed)
      return void 0;
    out.push(value);
    skipWhitespace(state);
    const code = state.text.charCodeAt(state.index);
    if (code === 44) {
      state.index += 1;
      skipWhitespace(state);
      continue;
    }
    if (code === 93) {
      state.index += 1;
      return out;
    }
    return fail(state);
  }
  return void 0;
}
function parseObject(state, depth) {
  state.index += 1;
  const out = {};
  skipWhitespace(state);
  if (state.text.charCodeAt(state.index) === 125) {
    state.index += 1;
    return out;
  }
  while (!state.failed) {
    skipWhitespace(state);
    if (state.text.charCodeAt(state.index) !== 34)
      return fail(state);
    const key = parseString(state);
    if (state.failed || key === void 0)
      return void 0;
    skipWhitespace(state);
    if (state.text.charCodeAt(state.index) !== 58)
      return fail(state);
    state.index += 1;
    const value = parseValue(state, depth + 1);
    if (state.failed)
      return void 0;
    Object.defineProperty(out, key, {
      value,
      enumerable: true,
      configurable: true,
      writable: true
    });
    skipWhitespace(state);
    const code = state.text.charCodeAt(state.index);
    if (code === 44) {
      state.index += 1;
      continue;
    }
    if (code === 125) {
      state.index += 1;
      return out;
    }
    return fail(state);
  }
  return void 0;
}
function parseValue(state, depth) {
  if (depth > MAX_DEPTH)
    return fail(state);
  skipWhitespace(state);
  if (state.index >= state.text.length)
    return fail(state);
  const code = state.text.charCodeAt(state.index);
  if (code === 123)
    return parseObject(state, depth);
  if (code === 91)
    return parseArray(state, depth);
  if (code === 34)
    return parseString(state);
  if (code === 45 || isDigit(code))
    return parseNumber(state);
  if (state.text.startsWith("true", state.index)) {
    state.index += 4;
    return true;
  }
  if (state.text.startsWith("false", state.index)) {
    state.index += 5;
    return false;
  }
  if (state.text.startsWith("null", state.index)) {
    state.index += 4;
    return null;
  }
  return fail(state);
}
function parseBoundedJson(text, maxBytes) {
  const bytes = utf8ByteLength(text);
  if (bytes > maxBytes)
    return { ok: false, reason: "too_large", offset: 0 };
  const state = { text, index: 0, failed: false };
  const value = parseValue(state, 0);
  skipWhitespace(state);
  if (state.failed || state.index !== text.length) {
    return { ok: false, reason: "invalid", offset: state.index };
  }
  return { ok: true, value };
}

// packages/shared/dist/graphql-query.js
function isGraphqlDigit(code) {
  return code >= 48 && code <= 57;
}
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function stripGraphqlStringsAndComments(document) {
  let out = "";
  let index = 0;
  const length = document.length;
  while (index < length) {
    const char = document[index];
    if (char === "#") {
      index += 1;
      while (index < length && document[index] !== "\n" && document[index] !== "\r") {
        index += 1;
      }
      out += " ";
      continue;
    }
    if (char === '"') {
      if (document.startsWith('"""', index)) {
        index += 3;
        let closed = false;
        while (index < length) {
          if (document[index] === "\\" && document.startsWith('"""', index + 1)) {
            index += 4;
            continue;
          }
          if (document.startsWith('"""', index)) {
            index += 3;
            closed = true;
            break;
          }
          index += 1;
        }
        if (!closed)
          return void 0;
      } else {
        index += 1;
        let closed = false;
        while (index < length) {
          const current = document[index];
          if (current === "\\") {
            if (index + 1 >= length)
              return void 0;
            index += 2;
            continue;
          }
          if (current === "\n" || current === "\r")
            return void 0;
          if (current === '"') {
            index += 1;
            closed = true;
            break;
          }
          index += 1;
        }
        if (!closed)
          return void 0;
      }
      out += " ";
      continue;
    }
    out += char;
    index += 1;
  }
  return out;
}
function dotTokenProblem(code) {
  for (let index = 0; index < code.length; index += 1) {
    if (code[index] !== ".")
      continue;
    if (code.startsWith("...", index)) {
      return "must not use fragment spreads or inline fragments";
    }
    const before = index > 0 ? code.charCodeAt(index - 1) : 0;
    const after = index + 1 < code.length ? code.charCodeAt(index + 1) : 0;
    if (!isGraphqlDigit(before) || !isGraphqlDigit(after)) {
      return "must not contain malformed dot tokens or fragment spreads";
    }
  }
  return void 0;
}
function graphqlDocumentVariableNames(document) {
  const code = stripGraphqlStringsAndComments(document);
  if (code === void 0)
    return [];
  const names = [];
  for (const match of code.matchAll(/\$([A-Za-z_][A-Za-z0-9_]*)/g)) {
    const name = match[1];
    if (name !== void 0)
      names.push(name);
  }
  return names;
}
function readOnlyGraphqlDocumentProblem(document, operationName) {
  const code = stripGraphqlStringsAndComments(document);
  if (code === void 0)
    return "must be a complete GraphQL query document";
  const trimmed = code.trim();
  if (trimmed.length === 0)
    return "must be a complete GraphQL query document";
  if (trimmed.startsWith("["))
    return "must not be a batched query";
  const spreadProblem = dotTokenProblem(code);
  if (spreadProblem !== void 0)
    return spreadProblem;
  const withoutVariables = code.replace(/\$[A-Za-z_][A-Za-z0-9_]*/g, "$var");
  if (!new RegExp(`^query\\s+${escapeRegExp(operationName)}\\b`).test(withoutVariables.trim())) {
    return `must start with the named query "${operationName}"`;
  }
  if (/\b(mutation|subscription|fragment)\b/.test(withoutVariables)) {
    return "must be a single read-only query without mutation, subscription or fragment definitions";
  }
  if (/__(schema|type|typename)\b/.test(withoutVariables)) {
    return "must not request GraphQL introspection fields";
  }
  const queryDefinitions = withoutVariables.match(/\bquery\b/g) ?? [];
  if (queryDefinitions.length !== 1) {
    return "must contain exactly one query operation";
  }
  return void 0;
}

// packages/extensions-sdk/src/recipe/constants.ts
var RECIPE_SCHEMA_VERSION = 2;
var RECIPE_SCHEMA_VERSION_V1 = 1;
var RECIPE_SUPPORTED_SCHEMA_VERSIONS = [
  RECIPE_SCHEMA_VERSION_V1,
  RECIPE_SCHEMA_VERSION
];
var RECIPE_BROWSE_OPERATIONS = ["browseLatest", "browsePopular"];
var RECIPE_OPERATIONS = [
  "search",
  "detail",
  "chapters",
  "pages",
  ...RECIPE_BROWSE_OPERATIONS
];
var RECIPE_TRANSFORMS_V1 = [
  "trim",
  "absolute-url",
  "number",
  "date-iso",
  "strip-html",
  "decode-entities"
];
var RECIPE_TRANSFORMS = [
  ...RECIPE_TRANSFORMS_V1,
  "path-segment",
  "split",
  "replace",
  "base64",
  "base64-decode"
];
var RECIPE_TRANSFORM_STRING_NAMES_V2 = [
  ...RECIPE_TRANSFORMS_V1,
  "path-segment",
  "base64",
  "base64-decode"
];
var RECIPE_PARAM_TYPES = ["string", "integer", "boolean"];
var RECIPE_ALLOWED_HEADERS = ["accept", "accept-language", "user-agent"];
var RECIPE_REQUEST_METHODS = ["GET", "HEAD", "POST"];
var RECIPE_CONTEXT_HEADERS = ["referer", "origin", "user-agent"];
var RECIPE_LIMITS = {
  /** Serialized recipe documents larger than this are rejected before parsing. */
  documentBytes: 64 * 1024,
  /** A response body larger than this is not parsed at all. */
  responseBytes: 4 * 1024 * 1024,
  /** Items a browse/search operation may return. More means the recipe selected wrong. */
  items: 250,
  /** Chapters one response may return (single-page HTML chapter lists can exceed 250). */
  chaptersItems: 2e3,
  /** Page images one chapter response may return (long webtoons can exceed 250 slices). */
  pagesItems: 1e3,
  /** Longest string a map field may produce. */
  stringLength: 8 * 1024,
  /** Longest stable release id a chapter map may produce. */
  releaseIdLength: 256,
  /** Path steps (`.key`, `[0]`, `[]`) in one expression. */
  pathSteps: 24,
  /** Characters in a CSS selector. */
  selectorLength: 512,
  /** Compounds (+ separators) in one selector. */
  selectorSteps: 16,
  /** DOM elements a selector walk may visit before it stops. */
  selectorNodes: 1e5,
  /** Total characters a bounded `:contains` predicate may inspect per walk. */
  selectorTextChars: 1e6,
  /** Pseudo-classes allowed in one v2 selector / one compound. */
  selectorPseudos: 8,
  selectorPseudosPerCompound: 4,
  /** Elements a relationship/selection list (`firstWhere`/`sortBy`) may inspect. */
  selectionList: 1e3,
  /** Path/key comparisons one selection expression may make before it fails. */
  selectionComparisons: 2e4,
  /** Characters in a map template. */
  templateLength: 2048,
  /** Named context entries one operation may declare. */
  contextEntries: 16,
  /** Most ordered request steps one v2 operation page may declare (default one). */
  steps: 3,
  /** Longest request URL built from a template. */
  urlLength: 2048,
  /** Longest request header value. */
  headerLength: 512,
  /** Largest POST body a reviewed v2 operation may send. */
  requestBodyBytes: 16 * 1024,
  /** Most fields or GraphQL variables a declared POST body may carry. */
  requestBodyFields: 32,
  /** Longest body field literal or GraphQL document. */
  bodyValueLength: 1024,
  graphqlDocumentLength: 8 * 1024,
  /** Requested result page. */
  page: 1e4,
  /** Requested results per page. */
  pageLimit: 100,
  /**
   * Most repeated values one v2 language grant may put on a request. A larger
   * selection is a typed unsupported mode before any request is made.
   */
  languageValues: 16,
  /**
   * Chapter pages one v2 feed job may fetch. It is the proposal's 20-request
   * per-pass budget and shares the same host request accounting.
   */
  chapterPages: 20,
  /**
   * Raw chapter rows one v2 feed job may map across pages, before release
   * dedupe. An explicit cap is not an error and never permanently disables the
   * provider; the feed reports `complete: false` with a continuation.
   */
  chapterRows: 2e3,
  /** Longest opaque chapter continuation token. */
  continuationLength: 512,
  /** Longest input string a bounded v2 transform will inspect. */
  transformInputLength: 16 * 1024,
  /** Longest string a bounded v2 transform may produce. */
  transformOutputLength: 8 * 1024,
  /** Longest separator literal an indexed `split` transform may declare. */
  transformSeparatorLength: 32,
  /** Longest literal search pattern a `replace` transform may declare. */
  transformPatternLength: 64,
  /** Longest literal replacement text a `replace` transform may declare. */
  transformReplacementLength: 1024,
  /** Most indexed parts (`split` / `path-segment` index bound, 0-based). */
  transformParts: 64,
  /**
   * Cooperative budget for the synchronous part of one operation (JSON parse,
   * selection, mapping). It is checked between steps; the network wait is
   * bounded separately by `request.timeoutMs`.
   */
  timeBudgetMs: 1500
};
var RECIPE_MAX_TIMEOUT_MS = 3e4;
var RECIPE_V2_MAP_FIELDS = ["communityScore", "chapterCount"];
var RECIPE_SCORE_SCALES = [5, 10, 100];
var SEARCH_OPTIONAL_FIELDS = ["coverUrl", ...RECIPE_V2_MAP_FIELDS];
var RECIPE_MAP_FIELDS = {
  search: { required: ["mangaId", "title"], optional: SEARCH_OPTIONAL_FIELDS },
  browseLatest: { required: ["mangaId", "title"], optional: SEARCH_OPTIONAL_FIELDS },
  browsePopular: { required: ["mangaId", "title"], optional: SEARCH_OPTIONAL_FIELDS },
  detail: {
    required: ["mangaId", "title"],
    optional: ["description", "coverUrl", "contentRating", "tags"]
  },
  chapters: {
    required: ["chapterId", "title", "index"],
    optional: ["publishedAt", "language", "releaseId"]
  },
  pages: { required: ["imageUrl"], optional: [] }
};

// packages/extensions-sdk/src/recipe/domain.ts
import { parse as parseHost } from "tldts";
function isAsciiLabel(label) {
  if (label.length === 0 || label.length > 63) return false;
  const first = label.charCodeAt(0);
  const last = label.charCodeAt(label.length - 1);
  const isAlnum = (code) => code >= 97 && code <= 122 || code >= 48 && code <= 57;
  if (!isAlnum(first) || !isAlnum(last)) return false;
  for (let index = 0; index < label.length; index += 1) {
    const code = label.charCodeAt(index);
    if (isAlnum(code) || code === 45) continue;
    return false;
  }
  return true;
}
function isPublicHostname(raw) {
  if (raw.length === 0 || raw.length > 253) return false;
  if (raw.endsWith(".")) return false;
  const labels = raw.split(".");
  if (labels.length < 2) return false;
  for (const label of labels) {
    if (!isAsciiLabel(label)) return false;
  }
  const parsed = parseHost(raw, { allowPrivateDomains: true });
  if (parsed.isIp === true) return false;
  return parsed.domain !== null;
}
function normalizeRecipeDomain(raw) {
  if (typeof raw !== "string") return { ok: false, reason: "must be a string" };
  if (raw.trim() !== raw) return { ok: false, reason: "must not have surrounding whitespace" };
  const value = raw.toLowerCase();
  if (value.startsWith("*.")) {
    const base = value.slice(2);
    if (!isPublicHostname(base)) {
      return {
        ok: false,
        reason: "wildcard must sit at or below a registrable public domain"
      };
    }
    return { ok: true, value };
  }
  if (value.includes("*")) {
    return { ok: false, reason: "only a leading * wildcard is allowed" };
  }
  if (!isPublicHostname(value)) {
    return { ok: false, reason: "must be a public hostname (not an IP or a public suffix)" };
  }
  return { ok: true, value };
}
function isDeclaredRecipeHost(domains, host) {
  return providerDomainsAllowHost(domains, host);
}

// packages/extensions-sdk/src/recipe/errors.ts
var RECIPE_ERROR_CODES = {
  invalid: "extensions.recipe.invalid",
  unsupportedVersion: "extensions.recipe.unsupported_version",
  documentTooLarge: "extensions.recipe.document_too_large",
  domainUndeclared: "extensions.recipe.domain.undeclared",
  paramsMissing: "extensions.recipe.params.missing",
  paramsInvalid: "extensions.recipe.params.invalid",
  requestInvalid: "extensions.recipe.request.invalid",
  parseInvalid: "extensions.recipe.parse.invalid",
  parseMissing: "extensions.recipe.parse.missing",
  parseAmbiguous: "extensions.recipe.parse.ambiguous",
  itemLimit: "extensions.recipe.limit.items",
  responseLimit: "extensions.recipe.limit.response",
  stringLimit: "extensions.recipe.limit.string",
  selectorLimit: "extensions.recipe.limit.selector",
  timeLimit: "extensions.recipe.limit.time",
  operationUnsupported: "extensions.recipe.operation.unsupported",
  grantDenied: "extensions.recipe.grant.denied",
  languageUnsupported: "extensions.recipe.language.unsupported",
  continuationInvalid: "extensions.recipe.continuation.invalid",
  continuationLimit: "extensions.recipe.continuation.limit",
  budgetLimit: "extensions.recipe.limit.budget",
  transportFailed: "extensions.recipe.transport.failed",
  rpcVersionMismatch: "extensions.recipe.rpc.version_mismatch",
  rpcProtocol: "extensions.recipe.rpc.protocol",
  rpcMessageTooLarge: "extensions.recipe.rpc.message_too_large",
  rpcPayloadInvalid: "extensions.recipe.rpc.payload_invalid",
  rpcDigestMismatch: "extensions.recipe.rpc.digest_mismatch",
  rpcRequestDenied: "extensions.recipe.rpc.request_denied",
  rpcRequestLimit: "extensions.recipe.rpc.request_limit",
  rpcLoadFailed: "extensions.recipe.rpc.load_failed",
  rpcCancelled: "extensions.recipe.rpc.cancelled",
  rpcTimeout: "extensions.recipe.rpc.timeout",
  rpcStale: "extensions.recipe.rpc.stale",
  rpcWorkerUnavailable: "extensions.recipe.rpc.worker_unavailable",
  rpcWorkerCrashed: "extensions.recipe.rpc.worker_crashed"
};
function recipeError(code, message, details) {
  return createAppError({
    code,
    message,
    ...details !== void 0 ? { details } : {}
  });
}

// packages/extensions-sdk/src/recipe/schema.ts
import * as z3 from "zod";

// packages/extensions-sdk/src/recipe/path.ts
function isKeyStart(code) {
  return code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95 || code === 36;
}
function isKeyPart(code) {
  return isKeyStart(code) || code >= 48 && code <= 57 || code === 45;
}
function isDigit2(code) {
  return code >= 48 && code <= 57;
}
function parseJsonPath(expression, root) {
  if (expression.length === 0) return { ok: false, reason: "syntax", at: 0 };
  if (expression.length > RECIPE_LIMITS.templateLength) {
    return { ok: false, reason: "too_long", at: 0 };
  }
  let index = 0;
  if (root) {
    if (!expression.startsWith("json")) return { ok: false, reason: "root", at: 0 };
    index = 4;
  }
  const steps = [];
  if (!root && isKeyStart(expression.charCodeAt(0))) {
    const start = index;
    index += 1;
    while (index < expression.length && isKeyPart(expression.charCodeAt(index))) {
      index += 1;
    }
    steps.push({ kind: "key", key: expression.slice(start, index) });
  }
  while (index < expression.length) {
    const code = expression.charCodeAt(index);
    if (code === 46) {
      index += 1;
      const start = index;
      if (index >= expression.length || !isKeyStart(expression.charCodeAt(index))) {
        return { ok: false, reason: "syntax", at: start };
      }
      index += 1;
      while (index < expression.length && isKeyPart(expression.charCodeAt(index))) {
        index += 1;
      }
      steps.push({ kind: "key", key: expression.slice(start, index) });
    } else if (code === 91) {
      index += 1;
      if (index >= expression.length) return { ok: false, reason: "syntax", at: index };
      if (expression.charCodeAt(index) === 93) {
        steps.push({ kind: "flatten" });
        index += 1;
      } else if (expression.charCodeAt(index) === 34) {
        index += 1;
        const start = index;
        while (index < expression.length && expression.charCodeAt(index) !== 34) {
          index += 1;
        }
        if (index >= expression.length || index === start) {
          return { ok: false, reason: "syntax", at: start };
        }
        steps.push({ kind: "key", key: expression.slice(start, index) });
        index += 1;
        if (index >= expression.length || expression.charCodeAt(index) !== 93) {
          return { ok: false, reason: "syntax", at: index };
        }
        index += 1;
      } else if (isDigit2(expression.charCodeAt(index))) {
        const start = index;
        while (index < expression.length && isDigit2(expression.charCodeAt(index))) {
          index += 1;
        }
        if (index >= expression.length || expression.charCodeAt(index) !== 93) {
          return { ok: false, reason: "syntax", at: index };
        }
        const parsed = Number(expression.slice(start, index));
        steps.push({ kind: "index", index: parsed });
        index += 1;
      } else {
        return { ok: false, reason: "syntax", at: index };
      }
    } else {
      return { ok: false, reason: "syntax", at: index };
    }
    if (steps.length > RECIPE_LIMITS.pathSteps) {
      return { ok: false, reason: "too_long", at: index };
    }
  }
  return { ok: true, steps };
}
function isJsonRootPath(expression) {
  return parseJsonPath(expression, true).ok;
}
function isJsonItemPath(expression) {
  return parseJsonPath(expression, false).ok;
}

// packages/extensions-sdk/src/recipe/selectors.ts
function isIdentStart(code) {
  return code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95 || code === 45;
}
function isIdentPart(code) {
  return isIdentStart(code) || code >= 48 && code <= 57;
}
function isWhitespace2(code) {
  return code === 32 || code === 9 || code === 10 || code === 13;
}
function skipWhitespace2(selector, start) {
  let index = start;
  while (index < selector.length && isWhitespace2(selector.charCodeAt(index))) index += 1;
  return index;
}
function readIdent(selector, start) {
  if (start >= selector.length || !isIdentStart(selector.charCodeAt(start))) {
    return { ok: false, at: start };
  }
  let index = start + 1;
  while (index < selector.length && isIdentPart(selector.charCodeAt(index))) index += 1;
  return { ok: true, value: selector.slice(start, index).toLowerCase(), next: index };
}
function readAttributeValue(selector, start) {
  if (start >= selector.length) return { ok: false, at: start };
  const quote = selector.charCodeAt(start);
  if (quote === 34 || quote === 39) {
    let index2 = start + 1;
    while (index2 < selector.length && selector.charCodeAt(index2) !== quote) index2 += 1;
    if (index2 >= selector.length) return { ok: false, at: start };
    return { ok: true, value: selector.slice(start + 1, index2), next: index2 + 1 };
  }
  let index = start;
  while (index < selector.length && !isWhitespace2(selector.charCodeAt(index)) && selector.charCodeAt(index) !== 93) {
    index += 1;
  }
  if (index === start) return { ok: false, at: start };
  return { ok: true, value: selector.slice(start, index), next: index };
}
function parseNthFormula(raw) {
  let formula = "";
  for (let index = 0; index < raw.length; index += 1) {
    const code = raw.charCodeAt(index);
    if (!isWhitespace2(code)) formula += raw.charAt(index).toLowerCase();
  }
  if (formula.length === 0) return void 0;
  if (formula === "odd") return { kind: "odd" };
  if (formula === "even") return { kind: "even" };
  let allDigits = true;
  for (let index = 0; index < formula.length; index += 1) {
    const code = formula.charCodeAt(index);
    if (code < 48 || code > 57) {
      allDigits = false;
      break;
    }
  }
  if (allDigits) {
    if (formula.length > 9) return void 0;
    const index = Number(formula);
    if (!Number.isSafeInteger(index) || index < 1) return void 0;
    return { kind: "index", index };
  }
  const nIndex = formula.indexOf("n");
  if (nIndex < 0 || formula.indexOf("n", nIndex + 1) >= 0) return void 0;
  const aText = formula.slice(0, nIndex);
  const bText = formula.slice(nIndex + 1);
  let a;
  if (aText === "" || aText === "+") a = 1;
  else if (aText === "-") a = -1;
  else {
    if (aText.length > 5) return void 0;
    const digits = aText.startsWith("+") || aText.startsWith("-") ? aText.slice(1) : aText;
    if (digits.length === 0) return void 0;
    for (let index = 0; index < digits.length; index += 1) {
      const code = digits.charCodeAt(index);
      if (code < 48 || code > 57) return void 0;
    }
    a = Number(aText);
    if (!Number.isSafeInteger(a) || a === 0) return void 0;
  }
  let b = 0;
  if (bText.length > 0) {
    if (bText.charCodeAt(0) !== 43 && bText.charCodeAt(0) !== 45) return void 0;
    if (bText.length > 6) return void 0;
    for (let index = 1; index < bText.length; index += 1) {
      const code = bText.charCodeAt(index);
      if (code < 48 || code > 57) return void 0;
    }
    b = Number(bText);
    if (!Number.isSafeInteger(b)) return void 0;
  }
  return { kind: "anb", a, b };
}
function parseRestrictedCompound(selector, start, state) {
  const parsed = parseCompound(selector, start, state, false);
  if (!parsed.ok) return parsed;
  if (parsed.compound.tag === null && parsed.compound.id === null && parsed.compound.classes.length === 0 && parsed.compound.attributes.length === 0) {
    return { ok: false, reason: "empty pseudo-class argument", at: start };
  }
  return parsed;
}
function readContainsArgument(selector, start) {
  if (start >= selector.length) {
    return { ok: false, reason: "unterminated :contains argument", at: start };
  }
  const quote = selector.charCodeAt(start);
  if (quote === 34 || quote === 39) {
    let text2 = "";
    let index2 = start + 1;
    while (index2 < selector.length) {
      const code = selector.charCodeAt(index2);
      if (code === quote) {
        index2 += 1;
        const after = skipWhitespace2(selector, index2);
        if (after >= selector.length || selector.charCodeAt(after) !== 41) {
          return { ok: false, reason: "unterminated :contains argument", at: index2 };
        }
        if (text2.length === 0) {
          return { ok: false, reason: "empty :contains argument", at: start };
        }
        return { ok: true, text: text2, next: after + 1 };
      }
      if (code === 92) {
        index2 += 1;
        if (index2 >= selector.length) {
          return { ok: false, reason: "unterminated :contains escape", at: index2 };
        }
        text2 += selector.charAt(index2);
        index2 += 1;
        continue;
      }
      text2 += selector.charAt(index2);
      index2 += 1;
    }
    return { ok: false, reason: "unterminated :contains argument", at: start };
  }
  let index = start;
  while (index < selector.length && selector.charCodeAt(index) !== 41) index += 1;
  if (index >= selector.length) {
    return { ok: false, reason: "unterminated :contains argument", at: start };
  }
  const text = selector.slice(start, index).trim();
  if (text.length === 0) {
    return { ok: false, reason: "empty :contains argument", at: start };
  }
  return { ok: true, text, next: index + 1 };
}
function parsePseudo(selector, start, state) {
  if (!state.extended) {
    return { ok: false, reason: "unsupported selector syntax", at: start };
  }
  const ident = readIdent(selector, start + 1);
  if (!ident.ok) return { ok: false, reason: "invalid pseudo-class", at: ident.at };
  let index = ident.next;
  if (index >= selector.length || selector.charCodeAt(index) !== 40) {
    return { ok: false, reason: "pseudo-class requires parentheses", at: index };
  }
  index += 1;
  index = skipWhitespace2(selector, index);
  let pseudo;
  if (ident.value === "not") {
    const inner = parseRestrictedCompound(selector, index, state);
    if (!inner.ok) return inner;
    index = skipWhitespace2(selector, inner.next);
    if (index >= selector.length || selector.charCodeAt(index) !== 41) {
      return { ok: false, reason: "unterminated :not argument", at: index };
    }
    index += 1;
    pseudo = { kind: "not", compound: inner.compound };
  } else if (ident.value === "has") {
    const inner = parseRestrictedCompound(selector, index, state);
    if (!inner.ok) return inner;
    index = skipWhitespace2(selector, inner.next);
    if (index >= selector.length || selector.charCodeAt(index) !== 41) {
      return { ok: false, reason: "unterminated :has argument", at: index };
    }
    index += 1;
    pseudo = { kind: "has", compound: inner.compound };
  } else if (ident.value === "nth-child") {
    const close = selector.indexOf(")", index);
    if (close < 0) {
      return { ok: false, reason: "unterminated :nth-child argument", at: index };
    }
    const formula = parseNthFormula(selector.slice(index, close));
    if (formula === void 0) {
      return { ok: false, reason: "unsupported :nth-child formula", at: index };
    }
    index = close + 1;
    pseudo = { kind: "nth-child", formula };
  } else if (ident.value === "contains") {
    const argument = readContainsArgument(selector, index);
    if (!argument.ok) return argument;
    index = argument.next;
    pseudo = { kind: "contains", text: argument.text };
  } else {
    return { ok: false, reason: "unsupported pseudo-class", at: start };
  }
  state.pseudos += 1;
  if (state.pseudos > RECIPE_LIMITS.selectorPseudos) {
    return { ok: false, reason: "selector has too many pseudo-classes", at: start };
  }
  return { ok: true, pseudo, next: index };
}
function parseCompound(selector, start, state, allowPseudos) {
  let index = start;
  let tag = null;
  const classes = [];
  let id = null;
  const attributes = [];
  const pseudos = [];
  let compoundPseudos = 0;
  const code = selector.charCodeAt(index);
  if (code === 42) {
    tag = "*";
    index += 1;
  } else if (isIdentStart(code)) {
    const ident = readIdent(selector, index);
    if (!ident.ok) return { ok: false, reason: "invalid tag name", at: ident.at };
    tag = ident.value;
    index = ident.next;
  }
  while (index < selector.length) {
    const marker = selector.charCodeAt(index);
    if (marker === 46 || marker === 35) {
      const ident = readIdent(selector, index + 1);
      if (!ident.ok) return { ok: false, reason: "invalid class or id", at: ident.at };
      if (marker === 46) classes.push(ident.value);
      else id = ident.value;
      index = ident.next;
      continue;
    }
    if (marker === 91) {
      index += 1;
      index = skipWhitespace2(selector, index);
      const name = readIdent(selector, index);
      if (!name.ok) return { ok: false, reason: "invalid attribute name", at: name.at };
      index = skipWhitespace2(selector, name.next);
      if (index >= selector.length) {
        return { ok: false, reason: "unterminated attribute selector", at: index };
      }
      if (selector.charCodeAt(index) === 93) {
        attributes.push({ name: name.value, operator: "exists" });
        index += 1;
        continue;
      }
      let operator;
      const opCode = selector.charCodeAt(index);
      if (opCode === 61) {
        operator = "equals";
        index += 1;
      } else if ((opCode === 42 || opCode === 94 || opCode === 36) && selector.charCodeAt(index + 1) === 61) {
        operator = opCode === 42 ? "contains" : opCode === 94 ? "startsWith" : "endsWith";
        index += 2;
      } else {
        return { ok: false, reason: "unsupported attribute operator", at: index };
      }
      index = skipWhitespace2(selector, index);
      const value = readAttributeValue(selector, index);
      if (!value.ok) return { ok: false, reason: "invalid attribute value", at: value.at };
      index = skipWhitespace2(selector, value.next);
      if (index >= selector.length || selector.charCodeAt(index) !== 93) {
        return { ok: false, reason: "unterminated attribute selector", at: index };
      }
      attributes.push({ name: name.value, operator, value: value.value });
      index += 1;
      continue;
    }
    if (marker === 58) {
      if (!allowPseudos || !state.extended) {
        return { ok: false, reason: "unsupported selector syntax", at: index };
      }
      const pseudo = parsePseudo(selector, index, state);
      if (!pseudo.ok) return pseudo;
      compoundPseudos += 1;
      if (compoundPseudos > RECIPE_LIMITS.selectorPseudosPerCompound) {
        return { ok: false, reason: "compound has too many pseudo-classes", at: index };
      }
      pseudos.push(pseudo.pseudo);
      index = pseudo.next;
      continue;
    }
    break;
  }
  if (tag === null && id === null && classes.length === 0 && attributes.length === 0) {
    return { ok: false, reason: "empty compound selector", at: start };
  }
  return {
    ok: true,
    compound: { tag, id, classes, attributes, pseudos },
    next: index
  };
}
function parseSelector(selector, options = {}) {
  if (selector.length === 0) return { ok: false, reason: "empty selector", at: 0 };
  if (selector.length > RECIPE_LIMITS.selectorLength) {
    return { ok: false, reason: "selector too long", at: 0 };
  }
  const state = { extended: options.extended === true, pseudos: 0 };
  const groups = [];
  let compounds = [];
  let combinators = [];
  let index = 0;
  let steps = 0;
  while (index < selector.length) {
    index = skipWhitespace2(selector, index);
    if (index >= selector.length) break;
    if (selector.charCodeAt(index) === 44) {
      return { ok: false, reason: "empty selector group", at: index };
    }
    const compound = parseCompound(selector, index, state, true);
    if (!compound.ok) return compound;
    compounds.push(compound.compound);
    steps += 1;
    if (steps > RECIPE_LIMITS.selectorSteps) {
      return { ok: false, reason: "selector has too many steps", at: index };
    }
    index = compound.next;
    const beforeWhitespace = index;
    index = skipWhitespace2(selector, index);
    const hadWhitespace = index > beforeWhitespace;
    if (index >= selector.length) break;
    const code = selector.charCodeAt(index);
    if (code === 44) {
      groups.push({ compounds, combinators });
      compounds = [];
      combinators = [];
      index += 1;
      continue;
    }
    if (code === 62) {
      combinators.push("child");
      index = skipWhitespace2(selector, index + 1);
      if (index >= selector.length) return { ok: false, reason: "dangling combinator", at: index };
      continue;
    }
    if (state.extended && code === 43) {
      combinators.push("adjacent");
      index = skipWhitespace2(selector, index + 1);
      if (index >= selector.length) return { ok: false, reason: "dangling combinator", at: index };
      continue;
    }
    if (state.extended && code === 126) {
      combinators.push("sibling");
      index = skipWhitespace2(selector, index + 1);
      if (index >= selector.length) return { ok: false, reason: "dangling combinator", at: index };
      continue;
    }
    if (hadWhitespace) {
      combinators.push("descendant");
      continue;
    }
    return { ok: false, reason: "unsupported selector syntax", at: index };
  }
  if (compounds.length === 0) return { ok: false, reason: "empty selector", at: index };
  groups.push({ compounds, combinators });
  return { ok: true, groups };
}

// packages/extensions-sdk/src/recipe/template.ts
function isParamStart(code) {
  return code >= 65 && code <= 90 || code >= 97 && code <= 122 || code === 95;
}
function isParamPart(code) {
  return isParamStart(code) || code >= 48 && code <= 57;
}
function parseTemplate(template) {
  const names = [];
  const seen = /* @__PURE__ */ new Set();
  let index = 0;
  while (index < template.length) {
    const open = template.indexOf("{", index);
    if (open < 0) {
      const stray2 = template.indexOf("}", index);
      if (stray2 >= 0) return { ok: false, reason: "stray }", at: stray2 };
      break;
    }
    const stray = template.indexOf("}", index);
    if (stray >= 0 && stray < open) return { ok: false, reason: "stray }", at: stray };
    const close = template.indexOf("}", open + 1);
    if (close < 0) return { ok: false, reason: "unterminated {", at: open };
    const name = template.slice(open + 1, close);
    if (name.length === 0) return { ok: false, reason: "empty placeholder", at: open };
    if (!isParamStart(name.charCodeAt(0))) {
      return { ok: false, reason: "placeholder must start with a letter or _", at: open + 1 };
    }
    for (let offset = 1; offset < name.length; offset += 1) {
      if (!isParamPart(name.charCodeAt(offset))) {
        return { ok: false, reason: "placeholder has an invalid character", at: open + 1 + offset };
      }
    }
    if (name.includes("{")) return { ok: false, reason: "nested {", at: open };
    if (!seen.has(name)) {
      seen.add(name);
      names.push(name);
    }
    index = close + 1;
  }
  return { ok: true, names };
}

// packages/extensions-sdk/src/recipe/step-ref.ts
var STEP_REF = /^\$\{step([0-9]{1,3})\.body\.([^{}]+)\}$/;
function parseRecipeStepRef(value) {
  const match = STEP_REF.exec(value);
  if (match === null) {
    return {
      ok: false,
      reason: "must be one ${stepN.body.<field-path>} reference (no expressions or other outputs)"
    };
  }
  const rawIndex = match[1] ?? "";
  if (rawIndex.length > 1 && rawIndex.startsWith("0")) {
    return { ok: false, reason: "step index must not have leading zeros" };
  }
  const stepIndex = Number(rawIndex);
  if (!Number.isSafeInteger(stepIndex) || stepIndex < 0) {
    return { ok: false, reason: "step index is invalid" };
  }
  const path = match[2] ?? "";
  if (path.length === 0 || !parseJsonPath(path, false).ok) {
    return {
      ok: false,
      reason: "must select one bounded stage output field path (for example data.id)"
    };
  }
  return { ok: true, stepIndex, path };
}

// packages/extensions-sdk/src/recipe/schema.ts
var httpsUrlSchema = z3.url({
  protocol: /^https$/,
  error: "must be an https URL"
});
var rootPathSchema = z3.string({ error: "must be a JSON path" }).min(1).max(512).refine(isJsonRootPath, {
  error: "must be a JSON path starting with json (for example json.data[])"
});
var jsonItemsSchema = z3.union([rootPathSchema, z3.array(rootPathSchema).min(2).max(3)], {
  error: "must be a JSON path, or two or three of them"
});
var itemPathSchema = z3.string({ error: "must be a JSON path" }).min(1).max(512).refine(isJsonItemPath, {
  error: "must be a JSON path relative to the item (for example title or data[0].id)"
});
var selectorSchemaV1 = z3.string({ error: "must be a CSS selector" }).min(1).max(RECIPE_LIMITS.selectorLength).refine((value) => parseSelector(value).ok, {
  error: "must be a supported CSS selector (tag, .class, #id, [attr], >, space, comma)"
});
var selectorSchemaV2 = z3.string({ error: "must be a CSS selector" }).min(1).max(RECIPE_LIMITS.selectorLength).refine((value) => parseSelector(value, { extended: true }).ok, {
  error: "must be a supported v2 CSS selector (tag, .class, #id, [attr], >, space, comma, +, ~, :not, :nth-child, :contains, :has)"
});
var templateSchema = z3.string({ error: "must be a template string" }).min(1).max(RECIPE_LIMITS.templateLength).refine((value) => parseTemplate(value).ok, { error: "must contain well-formed {placeholders}" });
var transformSchemaV1 = z3.enum(RECIPE_TRANSFORMS_V1, {
  error: `must be one of: ${RECIPE_TRANSFORMS_V1.join(", ")}`
});
var transformNameV2Schema = z3.enum(RECIPE_TRANSFORM_STRING_NAMES_V2, {
  error: `must be one of: ${RECIPE_TRANSFORM_STRING_NAMES_V2.join(", ")} or a bounded descriptor`
});
var transformDescriptorV2Schema = z3.union([
  z3.strictObject({
    name: z3.literal("path-segment"),
    index: z3.number().int().min(0).max(RECIPE_LIMITS.transformParts - 1).optional()
  }),
  z3.strictObject({
    name: z3.literal("split"),
    separator: z3.string().min(1).max(RECIPE_LIMITS.transformSeparatorLength),
    index: z3.number().int().min(0).max(RECIPE_LIMITS.transformParts - 1)
  }),
  z3.strictObject({
    name: z3.literal("replace"),
    pattern: z3.string().min(1).max(RECIPE_LIMITS.transformPatternLength),
    replacement: z3.string().max(RECIPE_LIMITS.transformReplacementLength)
  })
]);
var transformSchemaV2 = z3.union([transformNameV2Schema, transformDescriptorV2Schema]);
var paramNameSchema = z3.string().min(1).max(64).refine(
  (name) => {
    const parsed = parseTemplate(`{${name}}`);
    return parsed.ok && parsed.names.length === 1 && parsed.names[0] === name;
  },
  { error: "must be a placeholder name (letters, digits and _, starting with a letter or _)" }
);
var contextNameSchema = z3.string().min(1).max(32).refine(
  (name) => {
    const parsed = parseTemplate(`{${name}}`);
    return parsed.ok && parsed.names.length === 1 && parsed.names[0] === name;
  },
  { error: "must be a placeholder name (letters, digits and _, starting with a letter or _)" }
);
function isAllDigits(value) {
  if (value.length === 0) return false;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 48 || code > 57) return false;
  }
  return true;
}
function isSemver(value) {
  const parts = value.split(".");
  return parts.length === 3 && parts.every(isAllDigits);
}
function isSlug(value) {
  if (value.length === 0 || value.length > 64) return false;
  let previousHyphen = true;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    const isLower = code >= 97 && code <= 122;
    const isDigit3 = code >= 48 && code <= 57;
    if (isLower || isDigit3) {
      previousHyphen = false;
      continue;
    }
    if (code === 45 && !previousHyphen) {
      previousHyphen = true;
      continue;
    }
    return false;
  }
  return !previousHyphen;
}
var paramSpecSchema = z3.strictObject({
  type: z3.enum(RECIPE_PARAM_TYPES, { error: "must be string, integer or boolean" }),
  required: z3.boolean().optional(),
  default: z3.union([z3.string(), z3.number(), z3.boolean()]).optional(),
  min: z3.number().optional(),
  max: z3.number().optional(),
  minLength: z3.number().int().nonnegative().optional(),
  maxLength: z3.number().int().nonnegative().optional(),
  enum: z3.array(z3.union([z3.string(), z3.number(), z3.boolean()])).min(1).max(50).optional()
}).superRefine((spec, ctx) => {
  if (spec.type === "string") {
    if (spec.min !== void 0 || spec.max !== void 0) {
      ctx.addIssue({ code: "custom", message: "min/max apply to integer params only" });
    }
    if (spec.minLength !== void 0 && spec.maxLength !== void 0) {
      if (spec.minLength > spec.maxLength) {
        ctx.addIssue({ code: "custom", message: "minLength must not exceed maxLength" });
      }
    }
    if (spec.default !== void 0 && typeof spec.default !== "string") {
      ctx.addIssue({ code: "custom", message: "default must be a string", path: ["default"] });
    }
    if (spec.enum !== void 0 && spec.enum.some((entry) => typeof entry !== "string")) {
      ctx.addIssue({ code: "custom", message: "enum entries must be strings", path: ["enum"] });
    }
    return;
  }
  if (spec.type === "integer") {
    if (spec.minLength !== void 0 || spec.maxLength !== void 0) {
      ctx.addIssue({
        code: "custom",
        message: "minLength/maxLength apply to string params only"
      });
    }
    if (spec.min !== void 0 && spec.max !== void 0 && spec.min > spec.max) {
      ctx.addIssue({ code: "custom", message: "min must not exceed max" });
    }
    if (spec.default !== void 0) {
      if (typeof spec.default !== "number" || !Number.isInteger(spec.default)) {
        ctx.addIssue({
          code: "custom",
          message: "default must be an integer",
          path: ["default"]
        });
      }
    }
    if (spec.enum !== void 0 && spec.enum.some((entry) => !Number.isInteger(entry))) {
      ctx.addIssue({ code: "custom", message: "enum entries must be integers", path: ["enum"] });
    }
    return;
  }
  if (spec.min !== void 0 || spec.max !== void 0) {
    ctx.addIssue({ code: "custom", message: "min/max apply to integer params only" });
  }
  if (spec.minLength !== void 0 || spec.maxLength !== void 0) {
    ctx.addIssue({ code: "custom", message: "minLength/maxLength apply to string params only" });
  }
  if (spec.default !== void 0 && typeof spec.default !== "boolean") {
    ctx.addIssue({ code: "custom", message: "default must be a boolean", path: ["default"] });
  }
  if (spec.enum !== void 0 && spec.enum.some((entry) => typeof entry !== "boolean")) {
    ctx.addIssue({ code: "custom", message: "enum entries must be booleans", path: ["enum"] });
  }
});
var paramSpecSchemaV2 = z3.strictObject({
  type: z3.enum(RECIPE_PARAM_TYPES, { error: "must be string, integer or boolean" }),
  required: z3.boolean().optional(),
  default: z3.union([z3.string(), z3.number(), z3.boolean()]).optional(),
  min: z3.number().optional(),
  max: z3.number().optional(),
  minLength: z3.number().int().nonnegative().optional(),
  maxLength: z3.number().int().nonnegative().optional(),
  enum: z3.array(z3.union([z3.string(), z3.number(), z3.boolean()])).min(1).max(50).optional(),
  /** A bounded prior-step parameter ref (`${step0.body.data.id}`), v2 multi-step only. */
  from: z3.string().min(1).max(RECIPE_LIMITS.templateLength).optional()
}).superRefine((spec, ctx) => {
  const { from: _ignoredFrom, ...baseSpec } = spec;
  const base = paramSpecSchema.safeParse(baseSpec);
  if (!base.success) {
    for (const issue of base.error.issues) {
      ctx.addIssue({
        code: "custom",
        message: issue.message,
        path: issue.path
      });
    }
  }
  if (spec.from === void 0) return;
  const ref = parseRecipeStepRef(spec.from);
  if (!ref.ok) {
    ctx.addIssue({ code: "custom", message: ref.reason, path: ["from"] });
  }
  if (spec.default !== void 0) {
    ctx.addIssue({
      code: "custom",
      message: "a referenced param cannot also declare a default",
      path: ["default"]
    });
  }
});
var paramsSchemaV2 = z3.record(z3.string(), paramSpecSchemaV2).superRefine((params, ctx) => {
  for (const name of Object.keys(params)) {
    const parsed = parseTemplate(`{${name}}`);
    if (!parsed.ok || parsed.names[0] !== name) {
      ctx.addIssue({
        code: "custom",
        message: "param names must be letters, digits and _, starting with a letter or _",
        path: [name]
      });
    }
  }
});
var paramsSchema = z3.record(z3.string(), paramSpecSchema).superRefine((params, ctx) => {
  for (const name of Object.keys(params)) {
    const parsed = parseTemplate(`{${name}}`);
    if (!parsed.ok || parsed.names[0] !== name) {
      ctx.addIssue({
        code: "custom",
        message: "param names must be letters, digits and _, starting with a letter or _",
        path: [name]
      });
    }
  }
});
var headersSchema = z3.record(z3.string(), z3.string().max(RECIPE_LIMITS.headerLength)).superRefine((headers, ctx) => {
  const allowed = RECIPE_ALLOWED_HEADERS;
  for (const [name, value] of Object.entries(headers)) {
    if (!allowed.includes(name.toLowerCase())) {
      ctx.addIssue({
        code: "custom",
        message: `header is not allowed; use one of: ${RECIPE_ALLOWED_HEADERS.join(", ")}`,
        path: [name]
      });
    }
    let hasControl = false;
    for (let index = 0; index < value.length; index += 1) {
      const code = value.charCodeAt(index);
      if (code < 32 || code === 127) hasControl = true;
    }
    if (hasControl) {
      ctx.addIssue({
        code: "custom",
        message: "header value must not contain control characters",
        path: [name]
      });
    }
  }
});
var requestUrlField = z3.string().min(1).max(RECIPE_LIMITS.urlLength).refine((value) => value.startsWith("https://"), {
  error: "must start with https:// (the scheme cannot be templated)"
});
var requestShape = {
  url: requestUrlField,
  params: paramsSchema.default({}),
  headers: headersSchema.optional(),
  timeoutMs: z3.number().int().min(1e3).max(RECIPE_MAX_TIMEOUT_MS).optional()
};
var requestShapeV2 = {
  ...requestShape,
  params: paramsSchemaV2.default({})
};
function refineRequest(request, ctx) {
  const parsed = parseTemplate(request.url);
  if (!parsed.ok) {
    ctx.addIssue({ code: "custom", message: parsed.reason, path: ["url"] });
    return;
  }
  const declared = Object.keys(request.params);
  for (const name of parsed.names) {
    if (!declared.includes(name)) {
      ctx.addIssue({
        code: "custom",
        message: `placeholder {${name}} is not a declared param`,
        path: ["url"]
      });
    }
  }
}
var requestSchema = z3.strictObject({
  method: z3.literal("GET", { error: "only GET is supported" }).default("GET"),
  ...requestShape
}).superRefine(refineRequest);
var bodyFieldNameSchema = z3.string().min(1).max(64).refine((value) => /^[A-Za-z_][A-Za-z0-9_.-]*$/.test(value), {
  error: "must be a safe field name"
});
var bodyFieldValueSchema = z3.union([
  z3.string().max(RECIPE_LIMITS.bodyValueLength),
  z3.number().refine(Number.isFinite, { error: "must be a finite number" }),
  z3.boolean(),
  z3.strictObject({ param: paramNameSchema })
]);
var bodyFieldsSchema = z3.record(bodyFieldNameSchema, bodyFieldValueSchema).refine((fields) => Object.keys(fields).length <= RECIPE_LIMITS.requestBodyFields, {
  message: `body has more than ${RECIPE_LIMITS.requestBodyFields} fields`
});
var graphqlOperationNameSchema = z3.string().min(1).max(64).refine((value) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(value), {
  error: "must be a GraphQL operation name"
});
var graphqlBodySchema = z3.strictObject({
  kind: z3.literal("graphql"),
  operationName: graphqlOperationNameSchema,
  document: z3.string().min(1).max(RECIPE_LIMITS.graphqlDocumentLength),
  variables: bodyFieldsSchema.optional()
}).superRefine((body, ctx) => {
  const problem = readOnlyGraphqlDocumentProblem(body.document, body.operationName);
  if (problem !== void 0) {
    ctx.addIssue({ code: "custom", message: problem, path: ["document"] });
    return;
  }
  const declaredVariables = new Set(Object.keys(body.variables ?? {}));
  for (const name of graphqlDocumentVariableNames(body.document)) {
    if (!declaredVariables.has(name)) {
      ctx.addIssue({
        code: "custom",
        message: `GraphQL variable $${name} is not declared in variables`,
        path: ["variables"]
      });
      return;
    }
  }
});
var bodyV2Schema = z3.discriminatedUnion("kind", [
  z3.strictObject({ kind: z3.literal("form"), fields: bodyFieldsSchema }),
  z3.strictObject({ kind: z3.literal("json"), fields: bodyFieldsSchema }),
  graphqlBodySchema
]);
var sessionSlotNameSchema = z3.string().min(1).max(32).refine((value) => /^[a-z0-9][a-z0-9-]*$/.test(value), {
  error: "must be a lowercase slot name"
});
var requestStateSchema = z3.strictObject({
  cookies: z3.literal("isolated").optional(),
  token: z3.strictObject({
    slot: sessionSlotNameSchema,
    header: z3.enum(["authorization", "cookie"]),
    scheme: z3.enum(["bearer"]).optional()
  }).refine((token) => token.scheme === void 0 || token.header === "authorization", {
    message: "scheme applies to the authorization header only",
    path: ["scheme"]
  }).optional()
}).refine((state) => state.cookies !== void 0 || state.token !== void 0, {
  message: "state must declare cookies or a token slot"
});
function checkBodyValueParams(fields, params, ctx, path) {
  for (const [name, value] of Object.entries(fields)) {
    if (typeof value === "object" && value !== null && "param" in value) {
      const param = value.param;
      if (typeof param !== "string" || !Object.prototype.hasOwnProperty.call(params, param)) {
        ctx.addIssue({
          code: "custom",
          message: `body field "${name}" references an undeclared param`,
          path: [...path, name]
        });
      }
    }
  }
}
function refineRequestV2(request, ctx) {
  refineRequest(request, ctx);
  const authority = /^https:\/\/([^/?#]+)/.exec(request.url)?.[1];
  if (authority === void 0 || authority.includes("{")) {
    ctx.addIssue({
      code: "custom",
      message: "the request host must be a static https origin",
      path: ["url"]
    });
  } else if (authority.includes(":")) {
    ctx.addIssue({
      code: "custom",
      message: "the request host must not carry a port",
      path: ["url"]
    });
  }
  if (request.url.includes("#")) {
    ctx.addIssue({
      code: "custom",
      message: "a request URL may not carry a fragment",
      path: ["url"]
    });
  }
  const query = request.url.includes("?") ? request.url.slice(request.url.indexOf("?") + 1) : "";
  for (const part of query.split("&")) {
    const name = part.split("=")[0] ?? "";
    if (name.includes("{")) {
      ctx.addIssue({
        code: "custom",
        message: "a query parameter name may not be templated",
        path: ["url"]
      });
    }
  }
  const body = request.body;
  if (request.method === "POST") {
    if (body === void 0) {
      ctx.addIssue({
        code: "custom",
        message: "a POST request must declare its body",
        path: ["body"]
      });
    }
  } else if (body !== void 0) {
    ctx.addIssue({
      code: "custom",
      message: "only POST requests may declare a body",
      path: ["body"]
    });
  }
  if (body !== void 0) {
    if (body.kind === "graphql") {
      checkBodyValueParams(
        body.variables ?? {},
        request.params,
        ctx,
        ["body", "variables"]
      );
    } else {
      checkBodyValueParams(body.fields, request.params, ctx, [
        "body",
        "fields"
      ]);
    }
  }
}
var requestV2Schema = z3.strictObject({
  method: z3.enum(RECIPE_REQUEST_METHODS, { error: "must be GET, HEAD or POST" }),
  ...requestShapeV2,
  body: bodyV2Schema.optional(),
  contextHeaders: z3.array(z3.enum(RECIPE_CONTEXT_HEADERS)).max(RECIPE_CONTEXT_HEADERS.length).refine((headers) => new Set(headers).size === headers.length, {
    message: "contextHeaders must not repeat"
  }).optional(),
  state: requestStateSchema.optional()
}).superRefine(refineRequestV2);
var languageQueryParamSchema = z3.string().min(1).max(64).refine((name) => /^[A-Za-z0-9_.[\]]+$/.test(name), {
  error: "must be a query parameter name"
});
var languagePlanSchema = z3.discriminatedUnion("mode", [
  z3.strictObject({ mode: z3.literal("none") }),
  z3.strictObject({
    mode: z3.literal("one"),
    queryParam: languageQueryParamSchema
  }),
  z3.strictObject({
    mode: z3.literal("repeated"),
    queryParam: languageQueryParamSchema
  }),
  z3.strictObject({
    mode: z3.literal("full-feed"),
    localFilter: z3.literal("chapter-language").optional()
  })
]);
var stepV2Schema = z3.strictObject({
  method: z3.enum(RECIPE_REQUEST_METHODS, { error: "must be GET, HEAD or POST" }),
  ...requestShapeV2,
  body: bodyV2Schema.optional(),
  contextHeaders: z3.array(z3.enum(RECIPE_CONTEXT_HEADERS)).max(RECIPE_CONTEXT_HEADERS.length).refine((headers) => new Set(headers).size === headers.length, {
    message: "contextHeaders must not repeat"
  }).optional(),
  state: requestStateSchema.optional(),
  language: languagePlanSchema.optional()
}).superRefine(refineRequestV2);
var pagePaginationSchema = z3.strictObject({
  mode: z3.literal("page"),
  pageParam: paramNameSchema,
  limitParam: paramNameSchema.optional(),
  totalPath: rootPathSchema.optional()
});
var offsetPaginationSchema = z3.strictObject({
  mode: z3.literal("offset"),
  pageParam: paramNameSchema,
  limitParam: paramNameSchema,
  offsetParam: paramNameSchema,
  totalPath: rootPathSchema.optional()
});
var cursorPaginationSchema = z3.strictObject({
  mode: z3.literal("cursor"),
  cursorParam: paramNameSchema,
  nextPagePath: rootPathSchema
});
var paginationSchema = z3.discriminatedUnion("mode", [
  pagePaginationSchema,
  offsetPaginationSchema,
  cursorPaginationSchema
]);
var literalEqualsSchema = z3.union([
  z3.string().max(RECIPE_LIMITS.stringLength),
  z3.number().refine(Number.isFinite, { error: "must be a finite number" }),
  z3.boolean(),
  z3.null()
]);
var firstWhereSchema = z3.strictObject({
  field: itemPathSchema,
  equals: literalEqualsSchema,
  select: itemPathSchema.optional()
});
var jsonPathSelectionV2Schema = z3.strictObject({
  path: itemPathSchema,
  transform: transformSchemaV2.optional(),
  sortBy: itemPathSchema.optional(),
  order: z3.enum(["asc", "desc"]).optional(),
  select: itemPathSchema.optional(),
  firstWhere: firstWhereSchema.optional()
}).superRefine((selection, ctx) => {
  if (selection.sortBy === void 0) {
    if (selection.order !== void 0) {
      ctx.addIssue({
        code: "custom",
        message: "order requires sortBy",
        path: ["order"]
      });
    }
    if (selection.select !== void 0) {
      ctx.addIssue({
        code: "custom",
        message: "select requires sortBy",
        path: ["select"]
      });
    }
  }
  if (selection.select !== void 0 && selection.firstWhere !== void 0) {
    ctx.addIssue({
      code: "custom",
      message: "select cannot be combined with firstWhere (use firstWhere.select)",
      path: ["select"]
    });
  }
});
var jsonMapValueSchema = z3.union([
  itemPathSchema,
  z3.strictObject({ path: itemPathSchema, transform: transformSchemaV1.optional() }),
  z3.strictObject({ template: templateSchema, transform: transformSchemaV1.optional() })
]);
var jsonMapValueV2Schema = z3.union([
  itemPathSchema,
  jsonPathSelectionV2Schema,
  z3.strictObject({ template: templateSchema, transform: transformSchemaV2.optional() })
]);
var htmlMapValueSchema = z3.strictObject({
  selector: selectorSchemaV1.optional(),
  attr: z3.string().min(1).max(64).optional(),
  transform: transformSchemaV1.optional()
});
var htmlMapValueV2Schema = z3.strictObject({
  selector: selectorSchemaV2.optional(),
  attr: z3.string().min(1).max(64).optional(),
  transform: transformSchemaV2.optional()
});
var operationBaseFields = {
  request: requestSchema,
  baseUrl: httpsUrlSchema.optional(),
  pagination: paginationSchema.optional(),
  /**
   * Host-derived per-page Referer opt-in. Only the `pages` operation may
   * declare it; the engine derives `referer = <op origin>/` for its pages.
   */
  imageReferer: z3.literal("origin").optional()
};
var jsonOperationSchema = z3.strictObject({
  response: z3.literal("json"),
  ...operationBaseFields,
  items: rootPathSchema,
  context: z3.record(contextNameSchema, rootPathSchema).refine((value) => Object.keys(value).length <= RECIPE_LIMITS.contextEntries, {
    message: `context has more than ${RECIPE_LIMITS.contextEntries} entries`
  }).optional(),
  map: z3.record(z3.string(), jsonMapValueSchema)
});
var htmlOperationSchema = z3.strictObject({
  response: z3.literal("html"),
  ...operationBaseFields,
  items: selectorSchemaV1,
  map: z3.record(z3.string(), htmlMapValueSchema)
});
var operationSchema = z3.discriminatedUnion("response", [
  jsonOperationSchema,
  htmlOperationSchema
]);
var operationV2BaseFields = {
  request: requestV2Schema.optional(),
  /** Ordered multi-step request plan; mutually exclusive with `request`. */
  steps: z3.array(stepV2Schema).min(1).max(RECIPE_LIMITS.steps, {
    message: `an operation may declare at most ${RECIPE_LIMITS.steps} steps`
  }).optional(),
  baseUrl: httpsUrlSchema.optional(),
  pagination: paginationSchema.optional(),
  language: languagePlanSchema.optional(),
  /** Host-derived per-page Referer opt-in. Only the `pages` operation may declare it. */
  imageReferer: z3.literal("origin").optional(),
  /** The top of the source's own score range for `communityScore`; 10 when left out. */
  scoreScale: z3.literal(RECIPE_SCORE_SCALES).optional()
};
var jsonOperationV2Schema = z3.strictObject({
  response: z3.literal("json"),
  ...operationV2BaseFields,
  items: jsonItemsSchema,
  context: z3.record(contextNameSchema, rootPathSchema).refine((value) => Object.keys(value).length <= RECIPE_LIMITS.contextEntries, {
    message: `context has more than ${RECIPE_LIMITS.contextEntries} entries`
  }).optional(),
  map: z3.record(z3.string(), jsonMapValueV2Schema)
});
var htmlOperationV2Schema = z3.strictObject({
  response: z3.literal("html"),
  ...operationV2BaseFields,
  items: selectorSchemaV2,
  map: z3.record(z3.string(), htmlMapValueV2Schema)
});
var operationV2Schema = z3.discriminatedUnion("response", [
  jsonOperationV2Schema,
  htmlOperationV2Schema
]);
var sectionsSchema = z3.strictObject({
  latest: z3.strictObject({
    operation: z3.literal("browseLatest", {
      error: "latest must reference the browseLatest operation"
    })
  }).optional(),
  popular: z3.strictObject({
    operation: z3.literal("browsePopular", {
      error: "popular must reference the browsePopular operation"
    })
  }).optional()
});
function addOperationIssue(ctx, operation, message, path) {
  ctx.addIssue({
    code: "custom",
    message: `${operation}.${path.join(".")}: ${message}`,
    path: ["operations", operation, ...path]
  });
}
function checkMapOperation(ctx, operation, op) {
  const fields = RECIPE_MAP_FIELDS[operation];
  const allowed = [...fields.required, ...fields.optional];
  for (const key of Object.keys(op.map)) {
    if (!allowed.includes(key)) {
      addOperationIssue(ctx, operation, `unknown map field "${key}"`, ["map", key]);
    }
  }
  for (const key of fields.required) {
    if (!(key in op.map)) {
      addOperationIssue(ctx, operation, `required map field "${key}" is missing`, ["map", key]);
    }
  }
  if (op.response === "json") {
    const contextKeys = new Set(Object.keys(op.context ?? {}));
    for (const [key, entry] of Object.entries(op.map)) {
      if (typeof entry === "string" || !("template" in entry)) continue;
      const parsed = parseTemplate(entry.template);
      if (!parsed.ok) {
        addOperationIssue(ctx, operation, parsed.reason, ["map", key, "template"]);
        continue;
      }
      for (const name of parsed.names) {
        if (name !== "item" && !contextKeys.has(name)) {
          addOperationIssue(
            ctx,
            operation,
            `template placeholder {${name}} is not "item" or a declared context entry`,
            ["map", key, "template"]
          );
        }
      }
    }
  }
}
function checkScoreScale(ctx, operation, op) {
  if (op.scoreScale === void 0 || "communityScore" in op.map) return;
  addOperationIssue(ctx, operation, "scoreScale needs a communityScore map field", ["scoreScale"]);
}
function checkPaginationOperation(ctx, operation, op, declared) {
  const pagination = op.pagination;
  if (pagination === void 0) return;
  if (declared === void 0) return;
  const requireParam = (name, expected) => {
    const spec = declared[name];
    if (spec === void 0) {
      addOperationIssue(ctx, operation, `pagination param "${name}" is not declared`, [
        "pagination"
      ]);
      return;
    }
    if (spec.type !== expected) {
      addOperationIssue(ctx, operation, `pagination param "${name}" must be ${expected}`, [
        "pagination"
      ]);
    }
  };
  if (pagination.mode === "page") {
    requireParam(pagination.pageParam, "integer");
    if (pagination.limitParam !== void 0) requireParam(pagination.limitParam, "integer");
    return;
  }
  if (pagination.mode === "offset") {
    requireParam(pagination.pageParam, "integer");
    requireParam(pagination.limitParam, "integer");
    requireParam(pagination.offsetParam, "integer");
    return;
  }
  requireParam(pagination.cursorParam, "string");
}
function checkOperation(ctx, operation, op, domains) {
  checkMapOperation(ctx, operation, op);
  const explicitSteps = "steps" in op ? op.steps : void 0;
  const singleRequest = "request" in op ? op.request : void 0;
  if (explicitSteps !== void 0 && singleRequest !== void 0) {
    addOperationIssue(ctx, operation, "declare either request or steps, not both", ["steps"]);
  }
  if (explicitSteps === void 0 && singleRequest === void 0) {
    addOperationIssue(ctx, operation, "an operation needs a request or steps", ["request"]);
  }
  if ((operation === "browseLatest" || operation === "browsePopular") && explicitSteps !== void 0) {
    addOperationIssue(
      ctx,
      operation,
      "browse operations are single-request and cannot declare steps",
      ["steps"]
    );
  }
  const steps = explicitSteps !== void 0 ? explicitSteps.map((step, index) => ({
    request: step,
    index,
    explicit: true
  })) : singleRequest !== void 0 ? [{ request: singleRequest, index: 0, explicit: false }] : [];
  const finalStep = steps[steps.length - 1];
  checkPaginationOperation(ctx, operation, op, finalStep?.request.params);
  if ((operation === "browseLatest" || operation === "browsePopular") && steps.length > 0 && steps[0].request.method !== "GET") {
    addOperationIssue(ctx, operation, "browse operations must use GET", ["request", "method"]);
  }
  if (op.baseUrl !== void 0) {
    if (!URL.canParse(op.baseUrl)) {
      addOperationIssue(ctx, operation, "baseUrl is not a valid URL", ["baseUrl"]);
    } else {
      const host = new URL(op.baseUrl).hostname;
      if (!isDeclaredRecipeHost(domains, host)) {
        addOperationIssue(ctx, operation, `baseUrl host "${host}" is not in domains`, ["baseUrl"]);
      }
    }
  }
  if (operation !== "pages" && op.imageReferer !== void 0) {
    addOperationIssue(ctx, operation, "imageReferer is only allowed on the pages operation", [
      "imageReferer"
    ]);
  }
  for (const step of steps) {
    const derived = /* @__PURE__ */ new Set();
    if (op.pagination?.mode === "offset" && step === finalStep) {
      derived.add(op.pagination.pageParam);
    }
    const parsed = parseTemplate(step.request.url);
    if (parsed.ok) {
      const body = step.request.body;
      if (body !== void 0) {
        const fields = body.kind === "graphql" ? body.variables : body.fields;
        for (const value of Object.values(fields ?? {})) {
          if (typeof value === "object" && value !== null && "param" in value) {
            derived.add(value.param);
          }
        }
      }
      for (const name of Object.keys(step.request.params)) {
        const spec = step.request.params[name];
        const from = spec?.from;
        if (typeof from === "string") {
          const ref = parseRecipeStepRef(from);
          if (ref.ok && ref.stepIndex >= step.index) {
            addOperationIssue(
              ctx,
              operation,
              `param "${name}" must reference an earlier declared step (no self or forward references)`,
              step.explicit ? ["steps", step.index, "params", name, "from"] : ["request", "params", name, "from"]
            );
          }
        }
        if (!parsed.names.includes(name) && !derived.has(name)) {
          addOperationIssue(
            ctx,
            operation,
            `declared param "${name}" is not used in the url template`,
            step.explicit ? ["steps", step.index, "params", name] : ["request", "params", name]
          );
        }
      }
    }
    if (parsed.ok && parsed.names.length === 0 && URL.canParse(step.request.url)) {
      const host = new URL(step.request.url).hostname;
      if (!isDeclaredRecipeHost(domains, host)) {
        addOperationIssue(
          ctx,
          operation,
          `request host "${host}" is not in domains`,
          step.explicit ? ["steps", step.index, "url"] : ["request", "url"]
        );
      }
    }
  }
}
function checkLanguagePlanFor(ctx, operation, plan, request, path) {
  if (plan === void 0 || plan.mode === "none") return;
  if (plan.mode === "full-feed") {
    if (operation !== "chapters") {
      addOperationIssue(ctx, operation, "full-feed is only supported for chapters", path);
      return;
    }
    if (plan.localFilter === void 0) {
      addOperationIssue(
        ctx,
        operation,
        "a full-feed chapters operation must declare localFilter: chapter-language",
        path
      );
    }
    return;
  }
  if (Object.prototype.hasOwnProperty.call(request.params, plan.queryParam)) {
    addOperationIssue(
      ctx,
      operation,
      `language query param "${plan.queryParam}" is also a declared request param`,
      [...path, "queryParam"]
    );
    return;
  }
  const queryStart = request.url.indexOf("?");
  if (queryStart >= 0) {
    const query = request.url.slice(queryStart + 1);
    const names = new URLSearchParams(query).keys();
    for (const name of names) {
      if (name === plan.queryParam) {
        addOperationIssue(
          ctx,
          operation,
          `language query param "${plan.queryParam}" already appears in the URL template`,
          [...path, "queryParam"]
        );
        return;
      }
    }
  }
}
function checkLanguagePlan(ctx, operation, op) {
  if (op.steps !== void 0) {
    const last = op.steps.length - 1;
    for (let index = 0; index < op.steps.length; index += 1) {
      const step = op.steps[index];
      const { language, ...request } = step;
      checkLanguagePlanFor(ctx, operation, language, request, [
        "steps",
        index,
        "language"
      ]);
    }
    if (op.language !== void 0) {
      if (op.steps[last]?.language !== void 0) {
        addOperationIssue(
          ctx,
          operation,
          "language is already declared by the final step; declare it once",
          ["language"]
        );
      } else {
        const { ...finalRequest } = op.steps[last];
        checkLanguagePlanFor(ctx, operation, op.language, finalRequest, [
          "language"
        ]);
      }
    }
    return;
  }
  if (op.request === void 0) return;
  checkLanguagePlanFor(ctx, operation, op.language, op.request, ["language"]);
}
var operationsSchema = z3.strictObject({
  search: operationSchema.optional(),
  detail: operationSchema.optional(),
  chapters: operationSchema.optional(),
  pages: operationSchema.optional()
});
var operationsV2Schema = z3.strictObject({
  search: operationV2Schema.optional(),
  detail: operationV2Schema.optional(),
  chapters: operationV2Schema.optional(),
  pages: operationV2Schema.optional(),
  browseLatest: operationV2Schema.optional(),
  browsePopular: operationV2Schema.optional()
});
var LANGUAGE_SYNTAX = /^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/;
var languageAliasesSchema = z3.record(
  z3.string().min(1).max(MAX_LANGUAGE_TAG_LENGTH),
  z3.string().min(1).max(MAX_LANGUAGE_TAG_LENGTH)
).superRefine((aliases, ctx) => {
  const entries = Object.entries(aliases);
  if (entries.length > 32) {
    ctx.addIssue({ code: "custom", message: "languageAliases has too many entries" });
    return;
  }
  const seen = /* @__PURE__ */ new Set();
  for (const [raw, target] of entries) {
    if (!LANGUAGE_SYNTAX.test(raw)) {
      ctx.addIssue({
        code: "custom",
        message: "must be a language-tag-shaped code",
        path: [raw]
      });
      continue;
    }
    const lowered = raw.toLowerCase();
    if (seen.has(lowered)) {
      ctx.addIssue({ code: "custom", message: "duplicate alias", path: [raw] });
      continue;
    }
    seen.add(lowered);
    const canonical = normalizeLanguageTag(target);
    if (canonical === void 0 || canonical !== target) {
      ctx.addIssue({ code: "custom", message: "must be a canonical language code", path: [raw] });
    }
  }
});
var recipeLanguagesV1Schema = z3.array(z3.string().min(2).max(35), { error: "languages must be an array" }).min(1, { error: "languages must not be empty" });
var recipeLanguagesV2Schema = z3.array(z3.string().min(2).max(MAX_LANGUAGE_TAG_LENGTH), { error: "languages must be an array" }).min(1, { error: "languages must not be empty" }).max(64, { error: "languages has too many entries" }).superRefine((languages, ctx) => {
  const seen = /* @__PURE__ */ new Set();
  languages.forEach((language, index) => {
    const canonical = normalizeLanguageTag(language);
    if (canonical === void 0 || canonical !== language) {
      ctx.addIssue({
        code: "custom",
        message: "must be a canonical language code",
        path: [index]
      });
      return;
    }
    if (seen.has(language)) {
      ctx.addIssue({ code: "custom", message: "duplicate language", path: [index] });
      return;
    }
    seen.add(language);
  });
});
var contentFlagsSchema = z3.strictObject({
  nsfw: z3.boolean(),
  suggestive: z3.boolean(),
  violence: z3.boolean()
});
var capabilitiesSchema = z3.array(z3.enum(RECIPE_OPERATIONS), { error: "capabilities must be an array of operations" }).min(1).max(RECIPE_OPERATIONS.length);
var recipeIdentityShape = {
  id: z3.string().refine(isSlug, {
    error: "must be a lowercase slug (a-z, 0-9, single hyphens)"
  }),
  name: z3.string().min(1).max(120),
  version: z3.string().refine(isSemver, { error: "must be a three-part numeric version" }),
  source: httpsUrlSchema,
  /**
   * Host-derived cover Referer opt-in: cover images derived from this recipe
   * carry `<source origin>/` as their Referer. `source` is already https-only,
   * so the derived referer is always an https root origin; no free text.
   */
  imageReferer: z3.literal("origin").optional(),
  domains: z3.array(z3.string(), { error: "domains must be an array" }).min(1, { error: "domains must not be empty" }).max(32, { error: "domains has too many entries" }).superRefine((domains, ctx) => {
    const seen = /* @__PURE__ */ new Set();
    domains.forEach((domain, index) => {
      if (domain !== domain.toLowerCase()) {
        ctx.addIssue({ code: "custom", message: "must be lowercase", path: [index] });
        return;
      }
      const normalized = normalizeRecipeDomain(domain);
      if (!normalized.ok) {
        ctx.addIssue({ code: "custom", message: normalized.reason, path: [index] });
        return;
      }
      if (seen.has(normalized.value)) {
        ctx.addIssue({ code: "custom", message: "duplicate domain", path: [index] });
        return;
      }
      seen.add(normalized.value);
    });
  }),
  languageAliases: languageAliasesSchema.optional(),
  contentFlags: contentFlagsSchema,
  capabilities: capabilitiesSchema
};
function checkRecipeOperations(recipe, ctx, languagePlan) {
  const declared = new Set(recipe.capabilities);
  if (declared.size !== recipe.capabilities.length) {
    ctx.addIssue({
      code: "custom",
      message: "capabilities must not repeat",
      path: ["capabilities"]
    });
  }
  const operationNames = RECIPE_OPERATIONS.filter((name) => recipe.operations[name] !== void 0);
  for (const name of operationNames) {
    if (!declared.has(name)) {
      ctx.addIssue({
        code: "custom",
        message: `operation "${name}" is not declared in capabilities`,
        path: ["operations", name]
      });
    }
  }
  for (const name of recipe.capabilities) {
    if (recipe.operations[name] === void 0) {
      ctx.addIssue({
        code: "custom",
        message: `capability "${name}" has no operation`,
        path: ["operations", name]
      });
    }
  }
  if (operationNames.length === 0) {
    ctx.addIssue({
      code: "custom",
      message: "at least one operation is required",
      path: ["operations"]
    });
  }
  for (const name of operationNames) {
    const operation = recipe.operations[name];
    if (operation === void 0) continue;
    checkOperation(ctx, name, operation, recipe.domains);
    if (languagePlan) {
      checkLanguagePlan(ctx, name, operation);
      checkScoreScale(ctx, name, operation);
    } else {
      for (const key of RECIPE_V2_MAP_FIELDS) {
        if (key in operation.map) {
          addOperationIssue(ctx, name, `map field "${key}" needs schemaVersion 2`, ["map", key]);
        }
      }
    }
  }
  if (languagePlan && recipe.sections !== void 0) {
    const sectionOperation = (section) => {
      const reference = recipe.sections?.[section]?.operation;
      if (reference === void 0) return;
      if (recipe.operations[reference] === void 0 || !declared.has(reference)) {
        ctx.addIssue({
          code: "custom",
          message: `section "${section}" references an undeclared operation "${reference}"`,
          path: ["sections", section, "operation"]
        });
      }
    };
    sectionOperation("latest");
    sectionOperation("popular");
  }
}
var recipeDocumentV1Schema = z3.strictObject({
  schemaVersion: z3.literal(RECIPE_SCHEMA_VERSION_V1, {
    error: `schemaVersion must be ${RECIPE_SCHEMA_VERSION_V1}`
  }),
  ...recipeIdentityShape,
  languages: recipeLanguagesV1Schema,
  operations: operationsSchema
}).superRefine((recipe, ctx) => checkRecipeOperations(recipe, ctx, false));
var recipeDocumentV2Schema = z3.strictObject({
  schemaVersion: z3.literal(RECIPE_SCHEMA_VERSION, {
    error: `schemaVersion must be ${RECIPE_SCHEMA_VERSION}`
  }),
  ...recipeIdentityShape,
  languages: recipeLanguagesV2Schema,
  operations: operationsV2Schema,
  sections: sectionsSchema.optional()
}).superRefine((recipe, ctx) => checkRecipeOperations(recipe, ctx, true));
function estimateDocumentBytes(value) {
  const seen = /* @__PURE__ */ new WeakSet();
  let bytes = 0;
  const stack = [value];
  while (stack.length > 0) {
    const entry = stack.pop();
    if (typeof entry === "string") {
      bytes += utf8ByteLength(entry) + 2;
    } else if (entry === null || typeof entry === "number" || typeof entry === "boolean") {
      bytes += 8;
    } else if (typeof entry === "object") {
      if (seen.has(entry)) return "cycle";
      seen.add(entry);
      if (Array.isArray(entry)) {
        for (const item of entry) stack.push(item);
      } else {
        for (const [key, item] of Object.entries(entry)) {
          bytes += utf8ByteLength(key) + 4;
          stack.push(item);
        }
      }
    } else {
      bytes += 8;
    }
    if (bytes > RECIPE_LIMITS.documentBytes) return bytes;
  }
  return bytes;
}
function flattenIssues(issues) {
  const out = [];
  for (const issue of issues) {
    if (issue.code === "invalid_union") {
      for (const group of issue.errors) out.push(...flattenIssues(group));
      out.push(issue);
      continue;
    }
    out.push(issue);
  }
  return out;
}
function firstIssue(error) {
  let best;
  for (const issue of flattenIssues(error.issues)) {
    if (best === void 0 || issue.path.length > best.path.length) best = issue;
  }
  if (best === void 0) return { path: "", message: "recipe is invalid" };
  const parts = best.path.map(String);
  if (best.code === "unrecognized_keys") parts.push(...best.keys);
  return { path: parts.join("."), message: best.message };
}
function validateRecipeDocument(input) {
  const schemaVersion = typeof input === "object" && input !== null && !Array.isArray(input) ? input.schemaVersion : void 0;
  if (typeof input === "object" && input !== null && !Array.isArray(input) && "schemaVersion" in input && !RECIPE_SUPPORTED_SCHEMA_VERSIONS.includes(schemaVersion)) {
    return err(
      recipeError(
        RECIPE_ERROR_CODES.unsupportedVersion,
        `Recipe schemaVersion ${String(schemaVersion)} is not supported (expected ${RECIPE_SUPPORTED_SCHEMA_VERSIONS.join(" or ")}).`,
        { path: "schemaVersion" }
      )
    );
  }
  const size = estimateDocumentBytes(input);
  if (size === "cycle") {
    return err(
      recipeError(RECIPE_ERROR_CODES.invalid, "Recipe document contains a cycle.", {
        path: "$"
      })
    );
  }
  if (size > RECIPE_LIMITS.documentBytes) {
    return err(
      recipeError(
        RECIPE_ERROR_CODES.documentTooLarge,
        `Recipe document exceeds ${RECIPE_LIMITS.documentBytes} bytes.`,
        { size }
      )
    );
  }
  const parsed = schemaVersion === RECIPE_SCHEMA_VERSION_V1 ? recipeDocumentV1Schema.safeParse(input) : schemaVersion === RECIPE_SCHEMA_VERSION ? recipeDocumentV2Schema.safeParse(input) : recipeDocumentV1Schema.safeParse(input);
  if (!parsed.success) {
    const issue = firstIssue(parsed.error);
    return err(
      recipeError(
        RECIPE_ERROR_CODES.invalid,
        `Recipe is invalid${issue.path.length > 0 ? ` at ${issue.path}` : ""}: ${issue.message}`,
        { path: issue.path, reason: issue.message }
      )
    );
  }
  return ok(parsed.data);
}
function parseRecipeDocument(text) {
  const bytes = utf8ByteLength(text);
  if (bytes > RECIPE_LIMITS.documentBytes) {
    return err(
      recipeError(
        RECIPE_ERROR_CODES.documentTooLarge,
        `Recipe document exceeds ${RECIPE_LIMITS.documentBytes} bytes.`,
        { size: bytes }
      )
    );
  }
  const parsed = parseBoundedJson(text, RECIPE_LIMITS.documentBytes);
  if (!parsed.ok) {
    if (parsed.reason === "too_large") {
      return err(
        recipeError(
          RECIPE_ERROR_CODES.documentTooLarge,
          `Recipe document exceeds ${RECIPE_LIMITS.documentBytes} bytes.`,
          { size: bytes }
        )
      );
    }
    return err(
      recipeError(RECIPE_ERROR_CODES.invalid, "Recipe document is not valid JSON.", {
        path: "$",
        offset: parsed.offset
      })
    );
  }
  return validateRecipeDocument(parsed.value);
}

// packages/extensions-sdk/src/recipe/canonical.ts
function sortedValue(value) {
  if (Array.isArray(value)) return value.map(sortedValue);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0).map(([key, entry]) => [key, sortedValue(entry)])
  );
}
function canonicalDocumentText(document) {
  return JSON.stringify(sortedValue(document));
}
async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const view = new Uint8Array(digest);
  let hex = "";
  for (const byte of view) hex += byte.toString(16).padStart(2, "0");
  return hex;
}
function recipeDocumentDigest(document) {
  return sha256Hex(canonicalDocumentText(document));
}

// packages/extensions/src/core/registry-signatures.ts
import * as z4 from "zod";

// packages/extensions-sdk/dist/recipe/constants.js
var RECIPE_BROWSE_OPERATIONS2 = ["browseLatest", "browsePopular"];
var RECIPE_OPERATIONS2 = [
  "search",
  "detail",
  "chapters",
  "pages",
  ...RECIPE_BROWSE_OPERATIONS2
];
var RECIPE_TRANSFORMS_V12 = [
  "trim",
  "absolute-url",
  "number",
  "date-iso",
  "strip-html",
  "decode-entities"
];
var RECIPE_TRANSFORMS2 = [
  ...RECIPE_TRANSFORMS_V12,
  "path-segment",
  "split",
  "replace",
  "base64",
  "base64-decode"
];
var RECIPE_TRANSFORM_STRING_NAMES_V22 = [
  ...RECIPE_TRANSFORMS_V12,
  "path-segment",
  "base64",
  "base64-decode"
];
var RECIPE_LIMITS2 = {
  /** Serialized recipe documents larger than this are rejected before parsing. */
  documentBytes: 64 * 1024,
  /** A response body larger than this is not parsed at all. */
  responseBytes: 4 * 1024 * 1024,
  /** Items a browse/search operation may return. More means the recipe selected wrong. */
  items: 250,
  /** Chapters one response may return (single-page HTML chapter lists can exceed 250). */
  chaptersItems: 2e3,
  /** Page images one chapter response may return (long webtoons can exceed 250 slices). */
  pagesItems: 1e3,
  /** Longest string a map field may produce. */
  stringLength: 8 * 1024,
  /** Longest stable release id a chapter map may produce. */
  releaseIdLength: 256,
  /** Path steps (`.key`, `[0]`, `[]`) in one expression. */
  pathSteps: 24,
  /** Characters in a CSS selector. */
  selectorLength: 512,
  /** Compounds (+ separators) in one selector. */
  selectorSteps: 16,
  /** DOM elements a selector walk may visit before it stops. */
  selectorNodes: 1e5,
  /** Total characters a bounded `:contains` predicate may inspect per walk. */
  selectorTextChars: 1e6,
  /** Pseudo-classes allowed in one v2 selector / one compound. */
  selectorPseudos: 8,
  selectorPseudosPerCompound: 4,
  /** Elements a relationship/selection list (`firstWhere`/`sortBy`) may inspect. */
  selectionList: 1e3,
  /** Path/key comparisons one selection expression may make before it fails. */
  selectionComparisons: 2e4,
  /** Characters in a map template. */
  templateLength: 2048,
  /** Named context entries one operation may declare. */
  contextEntries: 16,
  /** Most ordered request steps one v2 operation page may declare (default one). */
  steps: 3,
  /** Longest request URL built from a template. */
  urlLength: 2048,
  /** Longest request header value. */
  headerLength: 512,
  /** Largest POST body a reviewed v2 operation may send. */
  requestBodyBytes: 16 * 1024,
  /** Most fields or GraphQL variables a declared POST body may carry. */
  requestBodyFields: 32,
  /** Longest body field literal or GraphQL document. */
  bodyValueLength: 1024,
  graphqlDocumentLength: 8 * 1024,
  /** Requested result page. */
  page: 1e4,
  /** Requested results per page. */
  pageLimit: 100,
  /**
   * Most repeated values one v2 language grant may put on a request. A larger
   * selection is a typed unsupported mode before any request is made.
   */
  languageValues: 16,
  /**
   * Chapter pages one v2 feed job may fetch. It is the proposal's 20-request
   * per-pass budget and shares the same host request accounting.
   */
  chapterPages: 20,
  /**
   * Raw chapter rows one v2 feed job may map across pages, before release
   * dedupe. An explicit cap is not an error and never permanently disables the
   * provider; the feed reports `complete: false` with a continuation.
   */
  chapterRows: 2e3,
  /** Longest opaque chapter continuation token. */
  continuationLength: 512,
  /** Longest input string a bounded v2 transform will inspect. */
  transformInputLength: 16 * 1024,
  /** Longest string a bounded v2 transform may produce. */
  transformOutputLength: 8 * 1024,
  /** Longest separator literal an indexed `split` transform may declare. */
  transformSeparatorLength: 32,
  /** Longest literal search pattern a `replace` transform may declare. */
  transformPatternLength: 64,
  /** Longest literal replacement text a `replace` transform may declare. */
  transformReplacementLength: 1024,
  /** Most indexed parts (`split` / `path-segment` index bound, 0-based). */
  transformParts: 64,
  /**
   * Cooperative budget for the synchronous part of one operation (JSON parse,
   * selection, mapping). It is checked between steps; the network wait is
   * bounded separately by `request.timeoutMs`.
   */
  timeBudgetMs: 1500
};
var RECIPE_V2_MAP_FIELDS2 = ["communityScore", "chapterCount"];
var SEARCH_OPTIONAL_FIELDS2 = ["coverUrl", ...RECIPE_V2_MAP_FIELDS2];

// packages/extensions-sdk/dist/recipe/canonical.js
function sortedValue2(value) {
  if (Array.isArray(value))
    return value.map(sortedValue2);
  if (value === null || typeof value !== "object")
    return value;
  return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0).map(([key, entry]) => [key, sortedValue2(entry)]));
}
function canonicalDocumentText2(document) {
  return JSON.stringify(sortedValue2(document));
}
async function sha256Hex2(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const view = new Uint8Array(digest);
  let hex = "";
  for (const byte of view)
    hex += byte.toString(16).padStart(2, "0");
  return hex;
}
function recipeDocumentDigest2(document) {
  return sha256Hex2(canonicalDocumentText2(document));
}

// packages/extensions/src/core/registry-signatures.ts
var DESCRIPTOR_FORMAT_VERSION = 2;
var CATALOG_TRUST_FORMAT_VERSION = 1;
var DESCRIPTOR_SIGNING_DOMAIN = "mangaverse.descriptor.v2";
var PUBLISHER_KEY_FINGERPRINT_DOMAIN = "mangaverse.publisher-key.v1";
var IDENTIFIER_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
var PROVIDER_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{0,127}$/;
var VERSION_PATTERN = /^\d+\.\d+\.\d+$/;
var DIGEST_PATTERN = /^[0-9a-f]{64}$/;
var FINGERPRINT_PATTERN = /^[A-Za-z0-9_-]{43}$/;
var BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;
var BASE64URL_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
var RECIPE_PERMISSIONS = ["network.http", "storage.local"];
var identifierSchema = z4.string().min(1).max(128).regex(IDENTIFIER_PATTERN, { error: "must be a bounded identifier" });
var providerIdSchema = z4.string().min(1).max(128).regex(PROVIDER_ID_PATTERN, { error: "must be a provider slug" });
var versionSchema = z4.string().regex(VERSION_PATTERN, { error: "must be a three-part numeric version" });
var digestSchema = z4.string().regex(DIGEST_PATTERN, { error: "must be a lowercase SHA-256 hex digest" });
var timestampSchema = z4.string().min(1).max(64).refine((value) => Number.isFinite(Date.parse(value)), { error: "must be an ISO timestamp" });
var base64UrlBytesSchema = (byteLength) => z4.string().min(1).max(512).refine((value) => base64UrlByteLength(value) === byteLength, {
  error: `must be base64url for ${byteLength} bytes`
});
var publicKeySchema = base64UrlBytesSchema(32);
var signatureSchema = base64UrlBytesSchema(64);
var domainSchema = z4.string().min(1).max(253).refine(isProviderDomainPattern, { error: "must be a bare hostname or *.wildcard" });
var httpsLocatorSchema = z4.string().min(1).max(2048).refine(
  (value) => {
    if (!URL.canParse(value)) return false;
    const url2 = new URL(value);
    return url2.protocol === "https:" && url2.username === "" && url2.password === "" && url2.hostname.length > 0;
  },
  { error: "must be a public HTTPS locator without credentials" }
);
var contentFlagsSchema2 = z4.strictObject({
  nsfw: z4.boolean(),
  suggestive: z4.boolean(),
  violence: z4.boolean()
});
var rotatedFromSchema = z4.strictObject({
  keyId: identifierSchema,
  signature: signatureSchema
});
var publisherKeyRecordSchema = z4.strictObject({
  keyId: identifierSchema,
  publisherId: identifierSchema,
  algorithm: z4.literal("Ed25519"),
  publicKey: publicKeySchema,
  status: z4.enum(["active", "revoked"]),
  validFrom: timestampSchema.optional(),
  validUntil: timestampSchema.optional(),
  rotatedFrom: rotatedFromSchema.optional()
});
var manualPublisherKeyInputSchema = z4.strictObject({
  publisherId: identifierSchema,
  keyId: identifierSchema,
  publicKey: publicKeySchema
});
var fingerprintSchema = z4.string().regex(FINGERPRINT_PATTERN, { error: "must be a base64url SHA-256 key fingerprint" });
var catalogKeyPinSchema = z4.strictObject({
  publisherId: identifierSchema,
  keyId: identifierSchema,
  record: publisherKeyRecordSchema,
  fingerprint: fingerprintSchema,
  trusted: z4.boolean(),
  firstSeenAt: timestampSchema,
  verifiedAt: timestampSchema.optional(),
  rotatedFromKeyId: identifierSchema.optional()
}).refine((pin) => pin.record.keyId === pin.keyId && pin.record.publisherId === pin.publisherId, {
  error: "key pin record must match its publisher and key id"
});
var catalogTrustRootSchema = z4.strictObject({
  formatVersion: z4.literal(CATALOG_TRUST_FORMAT_VERSION),
  keys: z4.array(publisherKeyRecordSchema).max(64),
  revokedKeys: z4.array(identifierSchema).max(128).optional(),
  revokedDigests: z4.array(digestSchema).max(128).optional()
});
var signedRecipeDescriptorSchema = z4.strictObject({
  formatVersion: z4.literal(DESCRIPTOR_FORMAT_VERSION),
  descriptorType: z4.literal("recipe"),
  registryId: identifierSchema,
  publisherId: identifierSchema,
  providerId: providerIdSchema,
  version: versionSchema,
  revision: z4.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
  keyId: identifierSchema,
  digest: digestSchema,
  artifactLocator: httpsLocatorSchema,
  minHostVersion: versionSchema.optional(),
  validFrom: timestampSchema.optional(),
  validUntil: timestampSchema.optional(),
  declaredDomains: z4.array(domainSchema).min(1).max(32),
  permissions: z4.array(identifierSchema).min(1).max(16),
  operations: z4.array(z4.enum(RECIPE_OPERATIONS2)).min(1).max(RECIPE_OPERATIONS2.length),
  languages: z4.array(z4.string().min(1).max(35)).min(1).max(64),
  contentFlags: contentFlagsSchema2,
  signature: signatureSchema
});
var revisionRecordSchema = z4.strictObject({
  publisherId: identifierSchema,
  providerId: providerIdSchema,
  descriptorType: z4.literal("recipe"),
  revision: z4.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
  digest: digestSchema
});
var registryTrustSchema = z4.strictObject({
  fingerprint: digestSchema,
  trusted: z4.boolean()
});
var catalogTrustStateSchema = z4.strictObject({
  formatVersion: z4.literal(CATALOG_TRUST_FORMAT_VERSION),
  revisions: z4.record(z4.string().min(1).max(300), revisionRecordSchema),
  revokedKeyIds: z4.array(identifierSchema).max(256),
  revokedDigests: z4.array(digestSchema).max(256),
  revokedKeyFingerprints: z4.array(fingerprintSchema).max(256).default([]),
  customKeys: z4.array(publisherKeyRecordSchema).max(64),
  pinnedKeys: z4.record(z4.string().min(1).max(300), catalogKeyPinSchema).default({}),
  registries: z4.record(z4.string().max(2048), registryTrustSchema)
});
function parseSignedRecipeDescriptor(input) {
  if (isPlainObject(input) && (input["signature"] === void 0 || input["signature"] === "")) {
    return err(
      createAppError({
        code: "extensions.catalog.signature_required",
        message: "A signed descriptor requires a publisher signature."
      })
    );
  }
  const parsed = signedRecipeDescriptorSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const path = issue?.path.join(".") ?? "";
    return err(
      createAppError({
        code: "extensions.catalog.descriptor_invalid",
        message: path.length > 0 ? `Signed descriptor is invalid at ${path}: ${issue?.message ?? "invalid value"}.` : "Signed descriptor is invalid.",
        details: { path }
      })
    );
  }
  return ok(parsed.data);
}
function base64UrlByteLength(value) {
  if (value.length === 0 || !BASE64URL_PATTERN.test(value)) return void 0;
  const remainder = value.length % 4;
  if (remainder === 1) return void 0;
  return Math.floor(value.length * 6 / 8);
}
function decodeBase64Url(value) {
  if (value.length === 0 || !BASE64URL_PATTERN.test(value) || value.length % 4 === 1) return null;
  const out = [];
  let accumulator = 0;
  let bits = 0;
  for (const char of value) {
    const index = BASE64URL_ALPHABET.indexOf(char);
    if (index < 0) return null;
    accumulator = accumulator << 6 | index;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push(accumulator >> bits & 255);
    }
  }
  if (bits > 0) {
    const mask = (1 << bits) - 1;
    if ((accumulator & mask) !== 0) return null;
  }
  return Uint8Array.from(out);
}
function encodeBase64Url(bytes) {
  let out = "";
  for (let index = 0; index < bytes.length; index += 3) {
    const b0 = bytes[index] ?? 0;
    const b1 = bytes[index + 1];
    const b2 = bytes[index + 2];
    out += BASE64URL_ALPHABET.charAt(b0 >> 2);
    out += BASE64URL_ALPHABET.charAt((b0 & 3) << 4 | (b1 ?? 0) >> 4);
    if (b1 === void 0) break;
    out += BASE64URL_ALPHABET.charAt((b1 & 15) << 2 | (b2 ?? 0) >> 6);
    if (b2 === void 0) break;
    out += BASE64URL_ALPHABET.charAt(b2 & 63);
  }
  return out;
}
function domainPrefix(domain, payload) {
  return `${domain}
${canonicalDocumentText2(payload)}`;
}
function publisherKeyFingerprintText(record3) {
  return domainPrefix(PUBLISHER_KEY_FINGERPRINT_DOMAIN, {
    algorithm: record3.algorithm,
    keyId: record3.keyId,
    publicKey: record3.publicKey,
    publisherId: record3.publisherId
  });
}
function publisherKeyFingerprintBytes(record3) {
  return new TextEncoder().encode(publisherKeyFingerprintText(record3));
}
function publisherKeyFingerprint(record3, subtleOption) {
  const subtle = subtleOption === void 0 ? globalThis.crypto?.subtle : subtleOption ?? void 0;
  if (subtle === void 0 || typeof subtle.digest !== "function") {
    return Promise.resolve(
      err(
        catalogError(
          "extensions.catalog.crypto_unsupported",
          "SHA-256 key fingerprinting is not supported by this runtime."
        )
      )
    );
  }
  return subtle.digest("SHA-256", toBufferSource(publisherKeyFingerprintBytes(record3))).then(
    (hash) => ok(encodeBase64Url(new Uint8Array(hash))),
    () => err(
      catalogError(
        "extensions.catalog.crypto_unsupported",
        "SHA-256 key fingerprinting is not supported by this runtime."
      )
    )
  );
}
function displayPublisherKeyFingerprint(fingerprint) {
  const bytes = decodeBase64Url(fingerprint);
  if (bytes === null) return fingerprint;
  const display = encodeBase64Url(bytes.slice(0, 16));
  const groups = display.match(/.{1,4}/g);
  return groups === null ? display : groups.join(" ");
}
function descriptorSigningText(descriptor) {
  const { signature: _signature, ...signed } = descriptor;
  return domainPrefix(DESCRIPTOR_SIGNING_DOMAIN, signed);
}
function descriptorSigningBytes(descriptor) {
  return new TextEncoder().encode(descriptorSigningText(descriptor));
}
function toBufferSource(bytes) {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}
function catalogError(code, message, details) {
  return createAppError({
    code,
    message,
    ...details !== void 0 ? { details } : {}
  });
}
function sameStringSet(left, right) {
  if (left.length !== right.length) return false;
  const a = [...new Set(left)].sort();
  const b = [...new Set(right)].sort();
  return a.length === b.length && a.every((value, index) => value === b[index]);
}
function verifyDescriptorAgainstRecipe(descriptor, recipe) {
  return recipeDocumentDigest2(recipe).then((digest) => {
    if (descriptor.digest !== digest) {
      return err(
        catalogError(
          "extensions.catalog.artifact_digest_mismatch",
          "The recipe artifact does not match the signed descriptor digest."
        )
      );
    }
    if (descriptor.providerId !== recipe.id || descriptor.version !== recipe.version) {
      return err(
        catalogError(
          "extensions.catalog.artifact_mismatch",
          "The recipe identity does not match the signed descriptor."
        )
      );
    }
    if (!sameStringSet(descriptor.declaredDomains, recipe.domains)) {
      return err(
        catalogError(
          "extensions.catalog.artifact_mismatch",
          "The recipe domains do not match the signed descriptor."
        )
      );
    }
    if (!sameStringSet(descriptor.languages, recipe.languages)) {
      return err(
        catalogError(
          "extensions.catalog.artifact_mismatch",
          "The recipe languages do not match the signed descriptor."
        )
      );
    }
    if (!sameStringSet(descriptor.operations, recipe.capabilities)) {
      return err(
        catalogError(
          "extensions.catalog.artifact_mismatch",
          "The recipe capabilities do not match the signed descriptor."
        )
      );
    }
    if (!sameStringSet(descriptor.permissions, RECIPE_PERMISSIONS)) {
      return err(
        catalogError(
          "extensions.catalog.artifact_mismatch",
          "The signed descriptor permissions are not the recipe permission set."
        )
      );
    }
    const flags = recipe.contentFlags;
    if (descriptor.contentFlags.nsfw !== flags.nsfw || descriptor.contentFlags.suggestive !== flags.suggestive || descriptor.contentFlags.violence !== flags.violence) {
      return err(
        catalogError(
          "extensions.catalog.artifact_mismatch",
          "The recipe content flags do not match the signed descriptor."
        )
      );
    }
    return ok(void 0);
  });
}
export {
  canonicalDocumentText,
  descriptorSigningBytes,
  displayPublisherKeyFingerprint,
  parseRecipeDocument,
  parseSignedRecipeDescriptor,
  publisherKeyFingerprint,
  recipeDocumentDigest,
  verifyDescriptorAgainstRecipe
};
