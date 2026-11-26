import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { CastPage } from "./pages/Cast";
import { HomePage } from "./pages/Home";
import { LibraryPage } from "./pages/Library";
import { ReadingPage } from "./pages/Reading";
import { SandboxPage } from "./pages/Sandbox";
import { SettingsPage } from "./pages/Settings";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="cast/:slug" element={<CastPage />} />
          <Route path="reading/:id" element={<ReadingPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="library/:slug" element={<LibraryPage />} />
          <Route path="sandbox" element={<SandboxPage />} />
          <Route path="sandbox/:slug" element={<SandboxPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
