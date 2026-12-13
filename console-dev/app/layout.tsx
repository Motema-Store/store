import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Motema — Console développeur',
  description: 'Publier et suivre ses applications sur Motema Store.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('motema-theme');if(t){document.documentElement.dataset.theme=t}}catch(e){}",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
