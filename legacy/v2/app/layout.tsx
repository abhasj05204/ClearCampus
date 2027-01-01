import "./globals.css";
export const metadata = {
  title: "ClearCampus • Academic portal",
  description: "Track coursework, attendance and exam clearance.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
