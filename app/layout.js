import './globals.css';

export const metadata = {
  title: 'Reports Hub',
  description: 'Internal dashboard for client Looker Studio reports',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
