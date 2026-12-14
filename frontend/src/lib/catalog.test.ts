import { describe, expect, it } from "vitest";
import { catalog, getMediaById, searchCatalog } from "./catalog";

describe("StreamSphere catalog", () => {
  it("loads a non-empty synthetic media catalog", () => {
    expect(catalog.length).toBeGreaterThanOrEqual(8);
  });

  it("returns all titles for the All category without a search query", () => {
    expect(searchCatalog(catalog, "", "All")).toHaveLength(catalog.length);
  });

  it("filters titles by category", () => {
    const movies = searchCatalog(catalog, "", "Movies");
    expect(movies.length).toBeGreaterThan(0);
    expect(movies.every((item) => item.category === "Movies")).toBe(true);
  });

  it("filters trending titles correctly", () => {
    const trending = searchCatalog(catalog, "", "Trending");
    expect(trending.length).toBeGreaterThan(0);
    expect(trending.every((item) => item.trending === true)).toBe(true);
  });

  it("searches titles without case sensitivity", () => {
    const results = searchCatalog(catalog, "BEYOND", "All");
    expect(results.some((item) => item.id === "ss-001")).toBe(true);
  });

  it("searches by genre and description", () => {
    expect(searchCatalog(catalog, "adventure", "All").length).toBeGreaterThan(0);
    expect(searchCatalog(catalog, "mysterious", "All").length).toBeGreaterThan(0);
  });

  it("trims whitespace from search queries", () => {
    const results = searchCatalog(catalog, "  Beyond  ", "All");
    expect(results).toHaveLength(1);
  });

  it("returns an empty result for unmatched search", () => {
    expect(searchCatalog(catalog, "no-such-title-xyz", "All")).toHaveLength(0);
  });

  it("combines category and search filters", () => {
    const results = searchCatalog(catalog, "science", "Documentary");
    expect(results.every((item) => item.category === "Documentary")).toBe(true);
    expect(results.length).toBeGreaterThan(0);
  });

  it("returns a known media item by ID", () => {
    expect(getMediaById("ss-001")?.title).toBe("Beyond the Horizon");
  });

  it("returns undefined for an unknown media ID", () => {
    expect(getMediaById("unknown-id")).toBeUndefined();
  });

  it("provides a playable demo asset URL for catalog entries", () => {
    expect(catalog.every((item) => item.videoUrl.startsWith("https://"))).toBe(true);
  });
});