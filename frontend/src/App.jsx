import { Component, lazy, Suspense } from "react";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import {
  BrowserRouter,
  Link,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./styles/App.css";
import ReleaseNotePopup from "./components/ReleaseNotePopup";

const EngagementRequests = lazy(
  () => import("./pages/EngagementRequests")
);
const ApprovalRequests = lazy(
  () => import("./pages/ApprovalRequests")
);
const GCCApprovalRequests = lazy(
  () => import("./pages/GCCApprovalRequests")
);
const Profile = lazy(() => import("./pages/Profile"));
const ReleaseNotesAdmin = lazy(
  () => import("./pages/ReleaseNotesAdmin")
);
const ReleaseNotesCenter = lazy(
  () => import("./pages/ReleaseNotesCenter")
);

class RouteLoadErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("Unable to load dashboard page:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="route-load-error" role="alert">
          <p>We couldn't load this page.</p>
          <button type="button" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

function NotFoundPage() {
  return (
    <section
      className="not-found-page"
      aria-labelledby="not-found-title"
    >
      <p className="not-found-code">404</p>
      <h1 id="not-found-title">Page not found</h1>
      <p>We couldn&apos;t find the page you&apos;re looking for.</p>
      <Link className="not-found-link" to="/requests">
        Return to My Requests
      </Link>
    </section>
  );
}

function AppLayout() {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] =
    useState(false);
  const [mobileOpen, setMobileOpen] =
    useState(false);
  const [isMobile, setIsMobile] =
    useState(false);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    const mobileQuery = window.matchMedia(
      "(max-width: 767px)"
    );

    const updateViewport = () => {
      setIsMobile(mobileQuery.matches);

      if (!mobileQuery.matches) {
        setMobileOpen(false);
      }
    };

    updateViewport();
    mobileQuery.addEventListener(
      "change",
      updateViewport
    );

    return () => {
      mobileQuery.removeEventListener(
        "change",
        updateViewport
      );
    };
  }, []);

  function handleMenuClick() {
    if (isMobile) {
      setMobileOpen((open) => !open);
      return;
    }

    setSidebarCollapsed((collapsed) => !collapsed);
  }

  const closeMobileNavigation = useCallback(() => {
    setMobileOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeMobileNavigation();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [closeMobileNavigation, mobileOpen]);

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <ToastContainer
        position="top-right"
        autoClose={3000}
        pauseOnHover
        closeButton
        hideProgressBar
      />

      <ReleaseNotePopup />

      <Header
        onMenuClick={handleMenuClick}
        mobileOpen={mobileOpen}
        menuButtonRef={menuButtonRef}
        navigationExpanded={
          isMobile ? mobileOpen : !sidebarCollapsed
        }
      />

      <div className="app-layout">
        <button
          type="button"
          className={`sidebar-backdrop ${
            mobileOpen ? "visible" : ""
          }`}
          aria-label="Close navigation"
          aria-hidden={!mobileOpen}
          tabIndex={mobileOpen ? 0 : -1}
          onClick={closeMobileNavigation}
        />
        <Sidebar
          collapsed={sidebarCollapsed && !isMobile}
          mobileOpen={mobileOpen}
          mobile={isMobile}
          onNavigate={isMobile ? closeMobileNavigation : undefined}
        />
        <main
          id="main-content"
          className="app-content"
          tabIndex={-1}
        >
          <RouteLoadErrorBoundary key={location.pathname}>
            <Suspense
              fallback={
                <div className="route-loading" role="status">
                  Loading page...
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<EngagementRequests />} />
                <Route path="/requests" element={<EngagementRequests />} />
                <Route path="/approvals" element={<ApprovalRequests />} />
                <Route path="/gcc-approvals" element={<GCCApprovalRequests />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/release-notes" element={<ReleaseNotesCenter />} />
                <Route path="/release-notes/admin" element={<ReleaseNotesAdmin />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </RouteLoadErrorBoundary>
        </main>
      </div>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;