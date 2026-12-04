// Register each new theme here, then add its components to the matching screen registry.
export const screenThemes = [{ id: "classic", label: "Classic Big Iron" }, { id: "christmas", label: "Big Iron Christmas" }] as const;
export type ThemeId = (typeof screenThemes)[number]["id"];
export type ScreenThemes = { request: ThemeId; nowPlaying: ThemeId };
export const defaultScreenThemes: ScreenThemes = { request: "classic", nowPlaying: "classic" };
export function isThemeId(value: unknown): value is ThemeId {
  return screenThemes.some(theme => theme.id === value);
}
export function normalizeScreenThemes(value: unknown): ScreenThemes {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return { request: isThemeId(v.request) ? v.request : "classic", nowPlaying: isThemeId(v.nowPlaying) ? v.nowPlaying : "classic" };
}
