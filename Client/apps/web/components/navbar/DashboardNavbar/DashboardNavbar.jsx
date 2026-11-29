'use client';

import Navbar from '../Navbar';

export default function DashboardNavbar({ authenticated , userName}) {
    return <Navbar authenticated={authenticated} userName={userName} />;
}
