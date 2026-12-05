import { getAdminSite } from "@/lib/tenant";
import { getAdminEditablePage } from "@/lib/queries/admin-dashboard";
import { PostEditor } from "@/components/admin/PostEditor";
import { notFound } from "next/navigation";

/**
 * Server page component loading an existing custom page by identifier and initializing the editor with its contents.
 *
 * @param {Object} props - Component properties.
 * @param {Promise<{ id: string }>} props.params - Promise resolving to route parameters with the unique target page database ID.
 * @returns {Promise<React.JSX.Element>} React JSX page editor view.
 */
export default async function EditPagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const site = await getAdminSite();
  if (!site) notFound();

  const page = getAdminEditablePage(site.id, id);
  if (!page) notFound();

  let supportedLocales = ["es", "en"];
  if (site.supportedLocales) {
    try {
      const parsed = JSON.parse(site.supportedLocales);
      if (Array.isArray(parsed) && parsed.length > 0) supportedLocales = parsed;
    } catch {}
  }

  return (
    <PostEditor
      siteId={site.id}
      siteDomain={site.domain}
      mode="page"
      supportedLocales={supportedLocales}
      isDubEnabled={false}
      initialPost={{
        id: page.id,
        title: page.title,
        slug: page.slug,
        content: page.content || "",
        contentMd: page.contentMd || "",
        contentHtml: page.contentHtml || "",
        contentFormat: page.contentFormat,
        excerpt: page.excerpt || "",
        coverImage: page.coverImage,
        status: page.status,
        publishedAt: page.publishedAt,
        locale: page.locale,
      }}
      availableCategories={[]}
      availableTags={[]}
    />
  );
}
