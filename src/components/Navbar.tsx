import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Store, PackageCheck, Settings } from "lucide-react";
import { useStore } from "../context/StoreContext";

export type NavTab = "store" | "installed" | "settings";

interface NavbarProps {
    currentTab: NavTab;
    onSelectTab: (tab: NavTab) => void;
}

export function Navbar({ currentTab, onSelectTab }: NavbarProps) {
    const { installedApps, updatableApps, setActiveCatalog } = useStore();
    const [isMenuHovered, setIsMenuHovered] = useState(false);
    const expanded = isMenuHovered;

    const navItems = [
        {
            id: "store" as NavTab,
            label: "Mağaza",
            icon: Store,
            badge: null as string | number | null,
        },
        {
            id: "installed" as NavTab,
            label: "Yüklü",
            icon: PackageCheck,
            badge:
                updatableApps.length > 0
                    ? `${updatableApps.length} Güncelleme`
                    : installedApps.length > 0
                      ? installedApps.length
                      : null,
        },
    ];

    const goToStore = () => {
        setActiveCatalog("all");
        onSelectTab("store");
    };

    return (
        <aside
            aria-label="Ana Gezinti Menüsü"
            className="koza-nav-rail pointer-events-none fixed left-0 top-0 z-40 flex h-screen w-20 shrink-0 select-none flex-col items-start justify-between overflow-visible bg-transparent py-3 pl-3 pr-0"
        >
            {/* Kapsül 1 (Üst): Marka logosu */}
            <motion.button
                type="button"
                onClick={goToStore}
                title="Koru Ana Sayfa"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: "spring", stiffness: 450, damping: 28 }}
                className="koza-nav-logo pointer-events-auto flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-[28px] border border-subtle bg-island/85 backdrop-blur-xl transition-colors hover:border-hover"
            >
                <img
                    src={`${import.meta.env.BASE_URL}assets/img/icon.png`}
                    alt="Koru"
                    className="h-8 w-8 object-contain"
                    referrerPolicy="no-referrer"
                />
            </motion.button>

            {/* Kapsül 2 (Orta): Gezinme */}
            <div className="relative my-auto flex w-14 items-center justify-start overflow-visible">
                <motion.nav
                    aria-label="Ana Sekmeler"
                    onMouseEnter={() => setIsMenuHovered(true)}
                    onMouseLeave={() => setIsMenuHovered(false)}
                    initial={false}
                    animate={{ width: expanded ? 220 : 56 }}
                    transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                        mass: 0.85,
                    }}
                    className={`koza-nav-panel pointer-events-auto absolute left-0 top-1/2 z-50 flex -translate-y-1/2 flex-col gap-1 overflow-hidden rounded-[28px] bg-island/85 p-1.5 backdrop-blur-xl transition-colors ${
                        expanded
                            ? "border border-hover"
                            : "border border-subtle"
                    }`}
                >
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = currentTab === item.id;
                        const isUpdateBadge =
                            item.id === "installed" && updatableApps.length > 0;

                        return (
                            <motion.button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                    if (item.id === "store") setActiveCatalog("all");
                                    onSelectTab(item.id);
                                }}
                                whileTap={{ scale: 0.96 }}
                                title={!expanded ? item.label : undefined}
                                aria-current={isActive ? "page" : undefined}
                                className={`relative flex h-11 w-full cursor-pointer items-center justify-start rounded-[22px] px-[12px] transition-colors ${
                                    isActive
                                        ? "font-semibold text-white"
                                        : "font-medium text-secondary hover:bg-card-hover hover:text-primary"
                                }`}
                            >
                                {isActive && (
                                    <motion.span
                                        layoutId="sidebarActivePill"
                                        transition={{
                                            type: "spring",
                                            stiffness: 460,
                                            damping: 34,
                                        }}
                                        className="absolute inset-0 rounded-[22px]"
                                        style={{ backgroundColor: "var(--accent)" }}
                                    />
                                )}

                                <div className="relative z-10 flex h-[18px] w-[18px] shrink-0 items-center justify-center">
                                    <Icon className="h-[18px] w-[18px]" />
                                    {isUpdateBadge && !isActive && (
                                        <span className="absolute -right-1 -top-1 h-2 w-2 animate-pulse rounded-full bg-amber-400" />
                                    )}
                                </div>

                                <AnimatePresence>
                                    {expanded && (
                                        <motion.span
                                            key="label"
                                            initial={{ opacity: 0, x: -8 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -6 }}
                                            transition={{
                                                duration: 0.16,
                                                ease: [0.22, 1, 0.36, 1],
                                            }}
                                            className="relative z-10 ml-3 truncate whitespace-nowrap text-[13px]"
                                        >
                                            {item.label}
                                        </motion.span>
                                    )}
                                </AnimatePresence>

                                <AnimatePresence>
                                    {expanded && item.badge !== null && (
                                        <motion.span
                                            key="badge"
                                            initial={{ opacity: 0, scale: 0.8 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.8 }}
                                            transition={{ duration: 0.15 }}
                                            className={`relative z-10 ml-auto whitespace-nowrap rounded-[22px] px-2 py-0.5 text-[11px] font-mono ${
                                                isActive
                                                    ? "bg-black/20 text-white"
                                                    : "border border-subtle bg-inner text-secondary"
                                            }`}
                                        >
                                            {item.badge}
                                        </motion.span>
                                    )}
                                </AnimatePresence>
                            </motion.button>
                        );
                    })}
                </motion.nav>
            </div>

            {/* Kapsül 3 (Alt): Ayarlar */}
            <div className="koza-nav-settings pointer-events-auto flex h-14 w-14 shrink-0 items-center justify-center rounded-[28px] border border-subtle bg-island/85 p-1.5 backdrop-blur-xl">
                <motion.button
                    type="button"
                    onClick={() => onSelectTab("settings")}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.92 }}
                    transition={{ type: "spring", stiffness: 450, damping: 28 }}
                    title="Ayarlar"
                    aria-label="Ayarlar"
                    aria-current={currentTab === "settings" ? "page" : undefined}
                    className={`relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-[22px] transition-colors ${
                        currentTab === "settings"
                            ? "text-white"
                            : "text-secondary hover:bg-card-hover hover:text-primary"
                    }`}
                    style={
                        currentTab === "settings"
                            ? { backgroundColor: "var(--accent)" }
                            : undefined
                    }
                >
                    <motion.span
                        animate={{ rotate: currentTab === "settings" ? 45 : 0 }}
                        transition={{
                            type: "spring",
                            stiffness: 350,
                            damping: 22,
                        }}
                        className="flex items-center justify-center"
                    >
                        <Settings className="h-[18px] w-[18px]" />
                    </motion.span>
                </motion.button>
            </div>
        </aside>
    );
}
