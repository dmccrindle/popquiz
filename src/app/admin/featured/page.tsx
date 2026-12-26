import AdminPageHeader from "@/components/admin/AdminPageHeader";
import FeaturedPanel from "@/components/admin/FeaturedPanel";

export default function FeaturedPage() {
  return (
    <div>
      <AdminPageHeader
        title="Featured Themes"
        subtitle="Seasonal tiles and background videos for the Apple TV home screen."
      />
      <FeaturedPanel />
    </div>
  );
}
