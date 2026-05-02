export const metadata = {
  title: "Admin Dashboard - PCFIX IT SOLUTIONS",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F4F3F0] text-gray-900">
      {children}
    </div>
  );
}
