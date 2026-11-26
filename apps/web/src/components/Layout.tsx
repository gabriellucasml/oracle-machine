import { NavLink, Outlet } from "react-router-dom";

const links = [
  ["/", "Desk"],
  ["/library", "Library"],
  ["/sandbox", "Sandbox"],
  ["/settings", "Settings"],
] as const;

export function Layout() {
  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <header className="top">
        <NavLink to="/" className="mark" end>
          Oracle Machine
        </NavLink>
        <nav>
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === "/"}>
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main id="content">
        <Outlet />
      </main>
    </>
  );
}
