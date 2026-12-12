import './header.css';

const links = [
  ['home', 'home', './index.html'],
  ['projects', 'work', './work.html'],
  ['gallery', 'photos', './photo.html'],
  ['about', 'about', './about.html'],
];

export default function Header({ currentPage, as: Container = 'header' }) {
  return (
    <Container className="topbar">
      <nav aria-label="Main navigation">
        {links.map(([page, label, href]) => (
          <a
            key={page}
            href={href}
            aria-current={page === currentPage ? 'page' : undefined}
          >
            {label}
          </a>
        ))}
      </nav>
    </Container>
  );
}
