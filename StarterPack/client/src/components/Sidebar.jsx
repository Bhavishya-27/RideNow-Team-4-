import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  Car,
  MapPin,
  Bus,
  Route,
  CalendarClock,
  Ticket,
  CreditCard,
  Tag,
  ShieldAlert,
  Bell,
  Users,
  Sliders,
  FileCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Role-based sidebar navigation links
const ROLE_LINKS = {
  user: [
    { name: 'Rider Home', path: '/rider', icon: LayoutDashboard },
    { name: 'Book a Ride', path: '/rides/book', icon: Car },
    { name: 'My Rides', path: '/rides', icon: MapPin },
    { name: 'Search Buses', path: '/buses/search', icon: Bus },
    { name: 'Bus Tickets', path: '/bus-tickets', icon: Ticket },
    { name: 'Payments & Invoices', path: '/payments', icon: CreditCard },
    { name: 'Safety / SOS', path: '/safety', icon: ShieldAlert },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Profile', path: '/profile', icon: User }
  ],
  driver: [
    { name: 'Driver Hub', path: '/driver', icon: LayoutDashboard },
    { name: 'Licence & Vehicle', path: '/driver/profile', icon: FileCheck },
    { name: 'My Rides', path: '/rides', icon: Car },
    { name: 'Safety / SOS', path: '/safety', icon: ShieldAlert },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Profile', path: '/profile', icon: User }
  ],
  bus_operator: [
    { name: 'Operator Hub', path: '/operator', icon: LayoutDashboard },
    { name: 'Manage Buses', path: '/operator/buses', icon: Bus },
    { name: 'Manage Routes', path: '/operator/routes', icon: Route },
    { name: 'Manage Schedules', path: '/operator/schedules', icon: CalendarClock },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Profile', path: '/profile', icon: User }
  ],
  admin: [
    { name: 'Admin Overview', path: '/admin', icon: LayoutDashboard },
    { name: 'Users & Drivers', path: '/admin/users', icon: Users },
    { name: 'Fare Rules', path: '/admin/fare-rules', icon: Sliders },
    { name: 'Promotions', path: '/admin/promotions', icon: Tag },
    { name: 'All Rides', path: '/rides', icon: Car },
    { name: 'Bus Fleet', path: '/operator/buses', icon: Bus },
    { name: 'Bus Routes', path: '/operator/routes', icon: Route },
    { name: 'Bus Schedules', path: '/operator/schedules', icon: CalendarClock },
    { name: 'Payments', path: '/payments', icon: CreditCard },
    { name: 'Safety Alerts', path: '/safety', icon: ShieldAlert },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Profile', path: '/profile', icon: User }
  ]
};

const Sidebar = ({ isOpen }) => {
  const { user } = useAuth();
  const links = ROLE_LINKS[user?.role] || ROLE_LINKS.user;

  return (
    <aside
      className={`fixed md:sticky top-[65px] left-0 h-[calc(100vh-65px)] w-64 glass border-r border-slate-800 transition-transform duration-300 z-30 md:translate-x-0 overflow-y-auto ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="p-5 flex flex-col h-full justify-between">
        <div className="space-y-6">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest px-3 block mb-3">
              Navigation
            </span>
            <nav className="space-y-1">
              {links.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    className={({ isActive }) =>
                      `flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/25'
                          : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                      }`
                    }
                  >
                    <Icon size={17} />
                    <span>{link.name}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        {user && (
          <div className="border-t border-slate-800/80 pt-4 mt-4 px-3 space-y-1">
            <p className="text-xs font-semibold text-slate-300 truncate">{user.name}</p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;
