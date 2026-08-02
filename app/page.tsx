'use client';

import { useEffect, useState } from 'react';
import { Navbar, type SiteUser } from '@/components/landing/navbar';
import { Hero } from '@/components/landing/hero';
import { Features } from '@/components/landing/features';
import { Stats } from '@/components/landing/stats';
import { Cta } from '@/components/landing/cta';
import { Footer } from '@/components/landing/footer';

export default function LandingPage() {
  const [user, setUser] = useState<SiteUser>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setUser(d?.user ?? null))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="flex-1">
      <Navbar user={loading ? null : user} />
      <Hero user={loading ? null : user} />
      <Features />
      <Stats />
      <Cta user={loading ? null : user} />
      <Footer />
    </main>
  );
}
