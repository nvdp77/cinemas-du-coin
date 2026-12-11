import "./globals.css";
export const metadata = {
  title: "Cinémas du coin",
  description: "Les séances de quatre cinémas réunies au même endroit."
};
export default function RootLayout({ children }) {
  return <html lang="fr"><body>{children}</body></html>;
}
