import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {title:"Knightfall 3D Chess",description:"Play 3D chess with friends online."};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
