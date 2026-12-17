import "../styles/Sidebar.css";
import { NavLink } from "react-router-dom";
import Tooltip from "@mui/material/Tooltip";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import AssignmentIcon from "@mui/icons-material/Assignment";
import FactCheckIcon from "@mui/icons-material/FactCheck";
import PersonIcon from "@mui/icons-material/Person";
import GroupsIcon from "@mui/icons-material/Groups";
import HistoryIcon from "@mui/icons-material/History";
import { useLocation } from "react-router-dom";


function Sidebar({ collapsed, mobileOpen, mobile, onNavigate }) {
  const { pathname } = useLocation();
  const menuGroups = [
    {
      label: null,
      items: [
        { label: "My Requests", path: "/requests", icon: <AssignmentIcon /> },
        { label: "Approvals", path: "/approvals", icon: <FactCheckIcon /> },
        { label: "GCC Approvals", path: "/gcc-approvals", icon: <GroupsIcon /> },
        { label: "Profile", path: "/profile", icon: <PersonIcon /> },
        {
          label: "Release Notes",
          path: "/release-notes",
          icon: <HistoryIcon />,
        },
      ],
    },
    {
      label: "Administration",
      className: "sidebar-group-admin",
      items: [
        {
          label: "Release Notes Admin",
          path: "/release-notes/admin",
          icon: <AdminPanelSettingsIcon />,
        },
      ],
    },
  ];

  return (
    <aside
      className={`sidebar ${
        collapsed ? "is-collapsed" : ""
      } ${mobileOpen ? "mobile-open" : ""}`}
      aria-label="Main navigation"
      aria-hidden={mobile && !mobileOpen}
      inert={mobile && !mobileOpen}
    >
      <nav
        id="main-navigation"
        className="sidebar-nav"
        aria-label="Primary"
      >
        {menuGroups.map((group) => (
          <div
            key={group.label || "main"}
            className={`sidebar-group ${group.className || ""}`}
          >
            {group.label && (
              <p className="sidebar-group-label">{group.label}</p>
            )}
            {group.items.map((item) => (
              <Tooltip
                key={item.label}
                title={collapsed ? item.label : ""}
                placement="right"
                arrow
                disableHoverListener={!collapsed || mobileOpen}
                disableFocusListener={!collapsed || mobileOpen}
              >
                <NavLink
                  to={item.path}
                  end
                  onClick={onNavigate}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    `menu-item ${
                      isActive ||
                      (item.path === "/requests" && pathname === "/")
                        ? "active"
                        : ""
                    }`
                  }
                >
                  <span className="menu-item-icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="menu-item-label">
                    {item.label}
                  </span>
                </NavLink>
              </Tooltip>
            ))}
          </div>
        ))}
      </nav>
    </aside>
  );
}

export default Sidebar;