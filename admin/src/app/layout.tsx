import "./globals.css";
import { Sidebar } from "@/components/Sidebar";

export const metadata = {
  title: "Cloud Gaming - Admin Dashboard",
  description: "Control plane for TensorDock GPU instances and player sessions",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="dark">
      <body className="bg-dark-950 text-gray-100 flex min-h-screen">
        <Sidebar />
        <main className="flex-1 overflow-y-auto p-8">{children}</main>
      </body>
    </html>
  );
}
