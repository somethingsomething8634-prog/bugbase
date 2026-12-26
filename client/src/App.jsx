import { useEffect } from "react";
import {
    BrowserRouter,
    Navigate,
    Route,
    Routes,
    useLocation
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import YourProjects from "./pages/YourProjects";
import ProjectWorkspace from "./pages/ProjectWorkspace";
import BrowseBugs from "./pages/BrowseBugs";
import ReportBug from "./pages/ReportBug";
import BugWorkspace from "./pages/BugWorkspace";
import Invitations from "./pages/Invitations";

import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";

function PageTitle() {
    const { pathname } = useLocation();

    useEffect(() => {
        const routes = [
            { path: "/login", title: "Bugbase" },
            { path: "/register", title: "Bugbase" },
            { path: "/dashboard", title: "Dashboard" },
            { path: "/projects", title: "Projects" },
            { path: "/invitations", title: "Invitations" }
        ];

        let title = routes.find(
            (route) => route.path === pathname
        )?.title;

        if (!title) {
            if (/^\/projects\/[^/]+\/bugs\/new$/.test(pathname)) {
                title = "Report Bug";
            } else if (/^\/projects\/[^/]+\/bugs$/.test(pathname)) {
                title = "Browse Bugs";
            } else if (/^\/projects\/[^/]+$/.test(pathname)) {
                title = "Project Workspace";
            } else if (/^\/bugs\/[^/]+$/.test(pathname)) {
                title = "Bug Workspace";
            }
        }

        document.title = title || "Bugbase";
    }, [pathname]);

    return null;
}

function PublicRoute({ children }) {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#050505]">
                <p className="text-sm font-medium text-[#8A8A8A]">
                    Checking authentication...
                </p>
            </div>
        );
    }

    return user ? <Navigate to="/dashboard" replace /> : children;
}

function AppRoutes() {
    const { user } = useAuth();

    return (
        <Routes>
            <Route
                path="/login"
                element={
                    <PublicRoute>
                        <Login />
                    </PublicRoute>
                }
            />

            <Route
                path="/register"
                element={
                    <PublicRoute>
                        <Register />
                    </PublicRoute>
                }
            />

            <Route element={<ProtectedRoute />}>
                <Route element={<MainLayout />}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/projects" element={<YourProjects />} />

                    <Route
                        path="/projects/:projectId"
                        element={<ProjectWorkspace />}
                    />

                    <Route
                        path="/projects/:projectId/bugs"
                        element={<BrowseBugs />}
                    />

                    <Route
                        path="/projects/:projectId/bugs/new"
                        element={<ReportBug />}
                    />

                    <Route
                        path="/bugs/:bugId"
                        element={<BugWorkspace />}
                    />

                    <Route
                        path="/invitations"
                        element={<Invitations />}
                    />
                </Route>
            </Route>

            <Route
                path="/"
                element={
                    <Navigate
                        to={user ? "/dashboard" : "/login"}
                        replace
                    />
                }
            />

            <Route
                path="*"
                element={
                    <Navigate
                        to={user ? "/dashboard" : "/login"}
                        replace
                    />
                }
            />
        </Routes>
    );
}

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <PageTitle />
                <AppRoutes />
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;