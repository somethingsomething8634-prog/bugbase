import { Outlet } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Sidebar from "../components/Sidebar";

function MainLayout() {
    return (
        <div className="min-h-screen bg-[#050505] text-[#E5E5E5]">
            <Sidebar />

            <main className="ml-[250px] min-h-screen w-[calc(100%-250px)]">
                <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-8">
                    <Outlet />
                </div>
            </main>

            <ToastContainer
                position="bottom-right"
                autoClose={3000}
                newestOnTop
                closeOnClick
                pauseOnHover
                draggable
                theme="dark"
                hideProgressBar
                icon={false}
                toastStyle={{
                    background: "#0B0B0B",
                    color: "#F5F5F5",
                    border: "1px solid #262626",
                    borderRadius: "8px",
                    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.35)",
                }}
            />
        </div>
    );
}

export default MainLayout;