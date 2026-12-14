
import "./globals.css";
import Providers from "./providers";

export const metadata = {
  title: "Super Admin | Coaching CRM",
  description: "Coaching CRM Super Admin Dashboard",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
