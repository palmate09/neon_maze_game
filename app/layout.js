import './globals.css';

export const metadata = {
  title: 'Neon Maze Challenge',
  description: 'An exciting maze puzzle game - Register, play, and compete on the leaderboard!',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <nav className="main-nav">
          <div className="nav-container">
            <a href="/" className="nav-logo">
              <span className="nav-logo-icon">🎮</span>
              Neon Maze
            </a>
            <ul className="nav-links">
              <li>
                <a href="/" className="nav-link">
                  <span className="nav-link-icon">📝</span>
                  <span>Register</span>
                </a>
              </li>
              <li>
                <a href="/play" className="nav-link">
                  <span className="nav-link-icon">🎯</span>
                  <span>Play</span>
                </a>
              </li>
              <li>
                <a href="/leaderboard" className="nav-link">
                  <span className="nav-link-icon">🏆</span>
                  <span>Leaderboard</span>
                </a>
              </li>
            </ul>
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
