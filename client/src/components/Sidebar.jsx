import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
    FaBell,
    FaFolder,
    FaEnvelope,
    FaHome,
    FaTimes,
    FaTrash
} from "react-icons/fa";
import { FiLogOut, FiBellOff } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import socket from "../socket";

const formatRelativeTime = (date) => {
    if (!date) return "";

    const timestamp = new Date(date).getTime();

    if (Number.isNaN(timestamp)) return "";

    const diff = Date.now() - timestamp;

    if (diff < 0) return "Just now";

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} min ago`;

    if (hours < 24) {
        return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
    }

    if (days === 1) return "Yesterday";
    if (days < 7) return `${days} days ago`;

    const weeks = Math.floor(days / 7);

    if (weeks < 5) {
        return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;
    }

    const months = Math.floor(days / 30);

    if (months < 12) {
        return `${months} ${months === 1 ? "month" : "months"} ago`;
    }

    const years = Math.floor(days / 365);

    return `${years} ${years === 1 ? "year" : "years"} ago`;
};

function Sidebar() {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [notificationOpen, setNotificationOpen] = useState(false);

    const [invitations, setInvitations] = useState([]);
    const [invitationCount, setInvitationCount] = useState(0);

    const storedUser = (() => {
        try {
            return JSON.parse(localStorage.getItem("user") || "{}");
        } catch {
            return {};
        }
    })();

    const userName =
        storedUser?.name ||
        storedUser?.fullName ||
        storedUser?.username ||
        storedUser?.email?.split("@")[0] ||
        "User";

    const userEmail = storedUser?.email || "";
    const userInitial = userName.charAt(0).toUpperCase();

    useEffect(() => {
        setUnreadCount(
            notifications.filter((notification) => !notification.read).length
        );
    }, [notifications]);

    useEffect(() => {
        const fetchNotifications = async () => {
            try {
                const res = await api.get("/notifications");
                const data = Array.isArray(res.data)
                    ? res.data
                    : res.data.notifications || [];

                setNotifications(data);
            } catch (err) {
                console.error("Failed to fetch notifications:", err);
            }
        };

        const fetchInvitations = async () => {
            try {
                const res = await api.get("/invitations");
                const invitationData = res.data.invitations || res.data || [];

                setInvitations(invitationData);
                setInvitationCount(invitationData.length);
            } catch (err) {
                console.error("Failed to fetch invitations:", err);
            }
        };

        fetchNotifications();
        fetchInvitations();

        const handleNewNotification = (notification) => {
            setNotifications((prev) => [
                notification,
                ...prev.filter((item) => item._id !== notification._id)
            ]);
        };

        const handleInvitationReceived = () => {
            fetchInvitations();
        };

        socket.on("newNotification", handleNewNotification);
        socket.on("invitations-updated", handleInvitationReceived);

        return () => {
            socket.off("newNotification", handleNewNotification);
            socket.off("invitations-updated", handleInvitationReceived);
        };
    }, []);

    const handleMarkRead = async (notificationId) => {
        try {
            await api.patch(`/notifications/${notificationId}/read`);

            setNotifications((prev) =>
                prev.map((notification) =>
                    notification._id === notificationId
                        ? { ...notification, read: true }
                        : notification
                )
            );
        } catch (err) {
            console.error("Failed to mark notification read:", err);
        }
    };

    const handleMarkAllRead = async () => {
        try {
            await api.patch("/notifications/read-all");

            setNotifications((prev) =>
                prev.map((notification) => ({
                    ...notification,
                    read: true
                }))
            );
        } catch (err) {
            console.error("Failed to mark all notifications read:", err);
        }
    };

    const handleDeleteNotification = async (notificationId) => {
        try {
            await api.delete(`/notifications/${notificationId}`);

            setNotifications((prev) =>
                prev.filter(
                    (notification) => notification._id !== notificationId
                )
            );
        } catch (err) {
            console.error("Failed to delete notification:", err);
        }
    };

    const handleNotificationClick = async (notification) => {
        if (notification.read) return;

        await handleMarkRead(notification._id);
    };

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const navItems = [
        {
            label: "Dashboard",
            path: "/dashboard",
            icon: <FaHome size={16} />
        },
        {
            label: "Projects",
            path: "/projects",
            icon: <FaFolder size={16} />
        },
        {
            label: "Invitations",
            path: "/invitations",
            icon: <FaEnvelope size={16} />,
            badge: invitationCount
        }
    ];

    return (
        <aside className="fixed left-0 top-0 z-50 h-screen w-[250px] border-r border-[#262626] bg-[#080808]">
            <div className="flex h-full flex-col">
                <nav className="flex-1 space-y-1 px-3 pt-6 pb-2">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive
                                    ? "bg-[#171717] text-white"
                                    : "text-[#8A8A8A] hover:bg-[#111111] hover:text-white"
                                }`
                            }
                        >
                            <span className="flex items-center justify-center">
                                {item.icon}
                            </span>

                            <span className="flex-1">{item.label}</span>

                            {item.badge > 0 && (
                                <span className="flex min-w-[20px] items-center justify-center rounded-full bg-[#262626] px-1.5 py-0.5 text-[11px] font-semibold text-white">
                                    {item.badge > 99 ? "99+" : item.badge}
                                </span>
                            )}
                        </NavLink>
                    ))}

                    <button
                        type="button"
                        onClick={() => setNotificationOpen((prev) => !prev)}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${notificationOpen
                                ? "bg-[#171717] text-white"
                                : "text-[#8A8A8A] hover:bg-[#111111] hover:text-white"
                            }`}
                    >
                        <span className="flex items-center justify-center">
                            <FaBell size={16} />
                        </span>

                        <span className="flex-1 text-left">
                            Notifications
                        </span>

                        {unreadCount > 0 && (
                            <span className="flex min-w-[20px] items-center justify-center rounded-full bg-[#262626] px-1.5 py-0.5 text-[11px] font-semibold text-white">
                                {unreadCount > 99 ? "99+" : unreadCount}
                            </span>
                        )}
                    </button>
                </nav>

                <div className="mt-auto px-3 py-4">
                    <div className="mb-2 flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-[#0D0D0D]">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#303030] bg-[#171717] text-sm font-semibold text-[#F5F5F5]">
                            {userInitial}
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-medium tracking-wide text-[#707070]">
                                Signed in as
                            </p>

                            <p className="mt-0.5 truncate text-sm font-semibold text-[#F5F5F5]">
                                {userName}
                            </p>

                            {userEmail && (
                                <p className="mt-0.5 truncate text-[11px] text-[#707070]">
                                    {userEmail}
                                </p>
                            )}
                        </div>
                    </div>

                    <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#8A8A8A] transition hover:bg-[#111111] hover:text-white"
                    >
                        <FiLogOut size={16} strokeWidth={1.7} />
                        <span>Log out</span>
                    </button>
                </div>
            </div>

            {notificationOpen && (
                <div className="fixed left-[258px] top-[90px] z-[60] flex max-h-[min(600px,80vh)] w-[370px] flex-col overflow-hidden rounded-xl border border-[#303030] bg-[#0B0B0B] shadow-2xl shadow-black/50">
                    <div className="flex items-center justify-between border-b border-[#262626] px-4 py-4">
                        <div>
                            <h2 className="text-sm font-semibold text-[#F5F5F5]">
                                Notifications
                            </h2>

                            <p className="mt-1 text-xs text-[#707070]">
                                {unreadCount} unread notifications
                            </p>
                        </div>

                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={handleMarkAllRead}
                                disabled={unreadCount === 0}
                                className="text-xs font-medium text-[#A3A3A3] transition hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                Mark all read
                            </button>

                            <button
                                type="button"
                                onClick={() => setNotificationOpen(false)}
                                className="text-[#707070] transition hover:text-white"
                                aria-label="Close notifications"
                            >
                                <FaTimes size={14} />
                            </button>
                        </div>
                    </div>

                    <div className="min-h-[120px] flex-1 overflow-y-auto custom-scrollbar">
                        {notifications.length === 0 ? (
                            <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
                                <div className="mb-3 flex h-[52px] w-[52px] items-center justify-center rounded-xl border border-[#303030] bg-[#171717]">
                                    <FiBellOff
                                        size={25}
                                        className="text-[#A3A3A3]"
                                    />
                                </div>

                                <p className="text-sm font-semibold text-[#E5E5E5]">
                                    You're all caught up
                                </p>

                                <p className="mt-1 text-xs text-[#707070]">
                                    You don't have any notifications right now.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2 p-3">
                                {notifications.map((notification) => (
                                    <div
                                        key={notification._id}
                                        className={`group flex gap-3 rounded-lg border px-3 py-3 transition ${notification.read
                                                ? "border-[#202020] bg-[#0B0B0B] hover:bg-[#121212]"
                                                : "border-transparent bg-[#171717] hover:bg-[#202020]"
                                            }`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleNotificationClick(
                                                    notification
                                                )
                                            }
                                            className="min-w-0 flex-1 text-left"
                                        >
                                            <div className="min-w-0">
                                                <p
                                                    className={`text-sm leading-5 ${notification.read
                                                            ? "text-[#858585]"
                                                            : "text-[#F5F5F5]"
                                                        }`}
                                                >
                                                    {notification.message}
                                                </p>

                                                <div className="mt-2 flex items-center gap-2">
                                                    <span
                                                        className={`rounded-full px-2 py-[3px] text-[10px] font-semibold leading-none tracking-wide ${notification.read
                                                                ? "bg-[#262626] text-[#858585]"
                                                                : "bg-[#60A5FA] text-[#071525]"
                                                            }`}
                                                    >
                                                        {notification.read
                                                            ? "READ"
                                                            : "NEW"}
                                                    </span>

                                                    <span className="text-[11px] text-[#737373]">
                                                        {formatRelativeTime(
                                                            notification.createdAt
                                                        )}
                                                    </span>
                                                </div>
                                            </div>
                                        </button>

                                        <div className="flex shrink-0 items-end pb-[3px]">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    handleDeleteNotification(
                                                        notification._id
                                                    )
                                                }
                                                title="Delete notification"
                                                aria-label="Delete notification"
                                                className="text-[#707070] transition hover:text-red-400"
                                            >
                                                <FaTrash size={12} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {notifications.length > 0 && (
                        <div className="px-4 py-3">
                            <p className="text-center text-[11px] text-[#707070]">
                                Showing your latest notifications
                            </p>
                        </div>
                    )}
                </div>
            )}
        </aside>
    );
}

export default Sidebar;