export const metadata = {
  title: "Self-Calling AI Agent",
  description: "An agent that calls itself until done"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'Inter, ui-sans-serif, system-ui, Arial', background: '#0b0f14', color: '#e6edf3' }}>
        <div style={{ maxWidth: 880, margin: '0 auto', padding: '24px' }}>
          {children}
        </div>
      </body>
    </html>
  );
}
