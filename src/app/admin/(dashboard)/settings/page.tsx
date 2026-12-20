import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/queries/settings";
import { SiteSettingsForm } from "@/components/admin/SiteSettingsForm";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function AdminSettingsPage() {
  const settings = await getSiteSettings();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Pricing &amp; Website Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure reservation policy, default kilometre pricing, rental
          conditions, and pickup desk contact info.
        </p>
      </div>

      <SiteSettingsForm settings={settings} />
    </div>
  );
}
