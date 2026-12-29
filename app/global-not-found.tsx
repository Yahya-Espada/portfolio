import type { Metadata } from "next";
import Mascot from "@/components/Mascot";
import { fonts } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = { title: "Page not found, Yahia Wafi" };

export default function NotFound() {
  return (
    <html lang="en" className={fonts}>
      <body className="lost">
        <Mascot pose="keeper" />
        <h1>Out!</h1>
        <p>That page is off the table. <span lang="fr">Cette page est sortie de la table.</span></p>
        <div className="actions"><a className="btn btn-ball" href="/">Back to the home page</a><a className="btn btn-white" href="/fr/" lang="fr">Retour à l'accueil</a></div>
      </body>
    </html>
  );
}
