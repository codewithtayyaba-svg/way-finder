import "./globals.css";
import "leaflet/dist/leaflet.css";
import Navbar from "@/components/navbar/navbar";

export const metadata = {
  title: "Way Finder | Plan Your Journey",
  description:
    "Plan trips, find nearby places and organize your journey with Way Finder.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        {children}
      </body>
    </html>
  );
}