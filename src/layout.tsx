import { Link, Outlet, useLocation } from "react-router-dom";
import { Zap, Menu, X, LayoutDashboard, Settings, User, Wand2 } from "lucide-react";
import { useState, useEffect } from "react";

export function Layout() {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [profilePic, setProfilePic] = useState<string | null>(null);

  useEffect(() => {
    const loadProfilePic = () => {
      const savedPic = localStorage.getItem("userProfilePic");
      setProfilePic(savedPic);
    };
    
    loadProfilePic();
    window.addEventListener("profilePicUpdated", loadProfilePic);
    return () => window.removeEventListener("profilePicUpdated", loadProfilePic);
  }, []);

  const navItems = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Image Generator", href: "/image-gen", icon: Wand2 },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  const toggleMenu = () => setIsMobileMenuOpen((prev) => !prev);

  return (
    <div className="flex h-screen bg-dark-bg text-[#e6edf3] font-sans overflow-hidden">
      {/* Sidebar Navigation */}
      <aside className="hidden md:flex w-64 border-r border-neon-blue/20 bg-dark-sidebar flex-col">
        <div className="p-6">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-neon-blue/10 border border-neon-blue flex items-center justify-center shadow-[0_0_15px_rgba(0,217,255,0.3)]">
              <Zap className="w-6 h-6 text-neon-blue" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">
              DESHI<span className="text-neon-blue">AI</span>
            </span>
          </Link>
        </div>
        
        <nav className="flex-1 px-4 space-y-2 mt-4">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                  isActive
                    ? "bg-neon-blue/10 text-neon-blue border border-neon-blue/20"
                    : "hover:bg-white/5 text-gray-400"
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4">
          <div className="p-4 rounded-2xl bg-gradient-to-br from-neon-blue/20 to-transparent border border-neon-blue/20">
            <p className="text-xs text-gray-400 mb-2 uppercase tracking-widest font-bold">Free Tokens</p>
            <div className="flex items-end gap-1">
              <span className="text-2xl font-bold text-white">45</span>
              <span className="text-xs text-gray-400 mb-1">/ 100</span>
            </div>
            <div className="w-full bg-black/40 h-1.5 rounded-full mt-3 overflow-hidden">
              <div className="bg-neon-blue h-full w-[45%]"></div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-white/5 flex items-center justify-between px-4 md:px-8 bg-dark-bg/80 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <button className="md:hidden text-neon-blue p-2" onClick={toggleMenu}>
              {isMobileMenuOpen ? <X /> : <Menu />}
            </button>
            <h1 className="text-lg font-medium text-white hidden sm:block">AI Control Center</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold">User</p>
              <p className="text-[10px] text-neon-blue uppercase tracking-tighter">Pro Plan Active</p>
            </div>
            <div className="w-10 h-10 rounded-full border border-neon-blue/40 p-0.5 shadow-[0_0_10px_rgba(0,217,255,0.2)] bg-dark-bg flex items-center justify-center overflow-hidden">
              {profilePic ? (
                <img src={profilePic} alt="Profile" className="w-full h-full object-cover rounded-full" />
              ) : (
                <User className="w-5 h-5 text-gray-500" />
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 flex flex-col">
          {/* Mobile Nav */}
          {isMobileMenuOpen && (
            <nav className="md:hidden mb-4 rounded-2xl border border-white/5 bg-dark-sidebar p-4 flex flex-col gap-2">
              {navItems.map((item) => {
                const isActive = location.pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-3 p-3 rounded-xl ${
                      isActive
                        ? "bg-neon-blue/10 text-neon-blue border border-neon-blue/20"
                        : "text-gray-400 hover:bg-white/5"
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
