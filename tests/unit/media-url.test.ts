import { describe, expect, it } from "vitest";
import { resolveHtmlMediaUrls, resolveMediaUrl } from "@/lib/utils/media";

describe("resolveMediaUrl", () => {
  it("resolves relative proxy paths against the configured blog domain", () => {
    expect(
      resolveMediaUrl("/api/uploads/sites/site-a/covers/photo.webp", "blog.example.com")
    ).toBe("https://blog.example.com/api/uploads/sites/site-a/covers/photo.webp");
  });

  it("uses HTTP for local blog domains", () => {
    expect(resolveMediaUrl("/api/uploads/photo.png", "localhost:3000")).toBe(
      "http://localhost:3000/api/uploads/photo.png"
    );
  });

  it("replaces legacy upload hosts and paths with the blog proxy URL", () => {
    expect(
      resolveMediaUrl("https://old.example.com/uploads/photo.png", "blog.example.com")
    ).toBe("https://blog.example.com/api/uploads/photo.png");

    expect(
      resolveMediaUrl(
        "https://bucket.r2.cloudflarestorage.com/sites/site-a/photo.png?X-Amz-Signature=abc",
        "blog.example.com"
      )
    ).toBe("https://blog.example.com/api/uploads/sites/site-a/photo.png");
  });

  it("keeps external CDN URLs untouched", () => {
    expect(
      resolveMediaUrl("https://cdn.example.com/assets/photo.png", "blog.example.com")
    ).toBe("https://cdn.example.com/assets/photo.png");
  });

  it("supports an explicit fallback base when no site domain is available", () => {
    expect(resolveMediaUrl("/api/uploads/photo.png", null, "https://admin.example.com")).toBe(
      "https://admin.example.com/api/uploads/photo.png"
    );
  });

  it("returns an empty string for empty input and the original value without a base", () => {
    expect(resolveMediaUrl("", "blog.example.com")).toBe("");
    expect(resolveMediaUrl("/api/uploads/photo.png", null)).toBe("/api/uploads/photo.png");
  });
});

describe("resolveHtmlMediaUrls", () => {
  it("rewrites relative media image sources to the blog domain", () => {
    const html = '<p>Hello</p><img src="/api/uploads/sites/site-a/photo.png" alt="Photo">';
    expect(resolveHtmlMediaUrls(html, "https://blog.example.com")).toBe(
      '<p>Hello</p><img src="https://blog.example.com/api/uploads/sites/site-a/photo.png" alt="Photo">'
    );
  });

  it("normalizes legacy absolute media URLs before resolving them", () => {
    const html = '<img src="https://old.example.com/uploads/photo.png">';
    expect(resolveHtmlMediaUrls(html, "https://blog.example.com")).toBe(
      '<img src="https://blog.example.com/api/uploads/photo.png">'
    );
  });

  it("leaves unrelated links and external images untouched", () => {
    const html =
      '<a href="/entry/post">Post</a><img src="https://cdn.example.com/photo.png">';
    expect(resolveHtmlMediaUrls(html, "https://blog.example.com")).toBe(html);
  });
});
