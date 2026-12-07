import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { CompanySettingsRecord, PageRoute } from '../types.ts';

interface FooterProps {
  settings: CompanySettingsRecord;
  onNavigate: (page: PageRoute) => void;
}

export const Footer: React.FC<FooterProps> = ({ settings, onNavigate }) => {
  const [unsubEmail, setUnsubEmail] = useState('');
  const [unsubStatus, setUnsubStatus] = useState<string | null>(null);
  const [showUnsub, setShowUnsub] = useState(false);

  const handleUnsubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnsubStatus(null);
    const res = await fetch('/api/newsletter/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: unsubEmail }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setUnsubStatus(data.message || 'You have been unsubscribed.');
      setUnsubEmail('');
    } else {
      setUnsubStatus(data.error || 'Could not process unsubscribe request.');
    }
  };

  const configuredSocials = [
    { label: 'Facebook', url: settings.socialLinks.facebook },
    { label: 'Instagram', url: settings.socialLinks.instagram },
    { label: 'TikTok', url: settings.socialLinks.tiktok },
    { label: 'YouTube', url: settings.socialLinks.youtube },
    { label: 'X / Twitter', url: settings.socialLinks.twitter },
    { label: 'Telegram', url: settings.socialLinks.telegram || '' },
    { label: 'LinkedIn', url: settings.socialLinks.linkedin || '' },
  ].filter((s) => Boolean(s.url && s.url.trim()));

  return (
    <footer className="bg-[#293858] text-slate-100 border-t border-slate-700/40">
      <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Column 1: Company Info */}
        <div className="space-y-4 min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <img
              src={settings.footer?.logoUrl || settings.logoUrl}
              alt={settings.brandName}
              className="h-11 w-auto max-w-[190px] rounded-lg bg-white px-2.5 py-1.5 object-contain shrink-0"
            />
            <div className="min-w-0">
              <h3 className="font-bold text-base text-white leading-snug">{settings.brandName}</h3>
              <p className="text-xs text-[#7CC4F2] font-medium">{settings.tagline}</p>
            </div>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            {settings.footer?.description ||
              `${settings.companyName}. Quality carpets, prayer mats, aluminum insulation sheets, mattresses, soundproofing, studio materials, pillows, and comforters.`}
          </p>
          <div className="flex items-start gap-2 text-xs text-slate-300 break-words">
            <MapPin className="w-4 h-4 text-[#7CC4F2] shrink-0 mt-0.5" />
            <span>{settings.addressText}</span>
          </div>
        </div>

        {/* Column 2: Direct Contact & Support */}
        <div className="space-y-3 min-w-0">
          <h4 className="text-sm font-bold uppercase tracking-wider text-white">Direct Contact</h4>
          <ul className="space-y-2.5 text-sm text-slate-200">
            <li className="flex items-center gap-2.5 min-w-0">
              <Phone className="w-4 h-4 text-[#7CC4F2] shrink-0" />
              <a href={`tel:${settings.phone.replace(/[^+0-9]/g, '')}`} className="hover:text-white font-mono-tabular break-all">
                {settings.phone}
              </a>
            </li>
            <li className="flex items-center gap-2.5 min-w-0">
              <MessageCircle className="w-4 h-4 text-[#7CC4F2] shrink-0" />
              <a
                href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white font-mono-tabular break-all"
              >
                WhatsApp: {settings.whatsapp}
              </a>
            </li>
            <li className="flex items-center gap-2.5 min-w-0">
              <Mail className="w-4 h-4 text-[#7CC4F2] shrink-0" />
              <a href={`mailto:${settings.email}`} className="hover:text-white break-all">
                {settings.email}
              </a>
            </li>
          </ul>

          <div className="pt-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">Social Channels</p>
            {configuredSocials.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {configuredSocials.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded bg-white/10 hover:bg-[#1178B9] text-xs font-medium text-white transition-colors"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Official social handles configurable in Admin Settings.
              </p>
            )}
          </div>
        </div>

        {/* Column 3: Navigation & Legal */}
        <div className="space-y-3 min-w-0">
          <h4 className="text-sm font-bold uppercase tracking-wider text-white">Quick Links & Legal</h4>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm text-slate-300">
            <button type="button" onClick={() => onNavigate('products')} className="text-left py-1 hover:text-white">
              Products
            </button>
            <button type="button" onClick={() => onNavigate('order')} className="text-left py-1 hover:text-white">
              Order Page
            </button>
            <button type="button" onClick={() => onNavigate('blog')} className="text-left py-1 hover:text-white">
              Blog & Studies
            </button>
            <button type="button" onClick={() => onNavigate('about')} className="text-left py-1 hover:text-white">
              About Us
            </button>
            <button type="button" onClick={() => onNavigate('faq')} className="text-left py-1 hover:text-white">
              FAQ
            </button>
            <button type="button" onClick={() => onNavigate('help-center')} className="text-left py-1 hover:text-white">
              Help Center
            </button>
            <button type="button" onClick={() => onNavigate('terms')} className="text-left py-1 hover:text-white">
              Terms & Conditions
            </button>
            <button type="button" onClick={() => onNavigate('privacy')} className="text-left py-1 hover:text-white">
              Privacy Policy
            </button>
            <button type="button" onClick={() => onNavigate('cookies')} className="text-left py-1 hover:text-white">
              Cookie Policy
            </button>
            <button type="button" onClick={() => onNavigate('contact')} className="text-left py-1 hover:text-white">
              Contact & Map
            </button>
          </div>
        </div>

        {/* Column 4: Newsletter Unsubscribe & Web Developer Attribution */}
        <div className="space-y-4 min-w-0">
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#7CC4F2]">Newsletter Preferences</h4>
            <p className="text-xs text-slate-300">
              Need to opt out from product and promotion emails?
            </p>
            <button
              type="button"
              onClick={() => setShowUnsub((v) => !v)}
              className="text-xs font-semibold text-white underline underline-offset-4 hover:text-[#7CC4F2] py-1"
            >
              {showUnsub ? 'Hide unsubscribe form' : 'Unsubscribe an email'}
            </button>
            {showUnsub && (
              <form onSubmit={handleUnsubscribe} className="space-y-2 pt-1">
                <input
                  type="email"
                  required
                  value={unsubEmail}
                  onChange={(e) => setUnsubEmail(e.target.value)}
                  placeholder="Enter subscribed email"
                  className="w-full px-2.5 py-2 rounded bg-white text-[#293858] text-xs"
                />
                <button
                  type="submit"
                  className="w-full min-h-[38px] py-1.5 rounded bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold"
                >
                  Confirm Unsubscribe
                </button>
                {unsubStatus && (
                  <p className="text-[11px] text-[#7CC4F2] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    {unsubStatus}
                  </p>
                )}
              </form>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-black/15 border border-white/10 text-xs text-slate-300 space-y-1">
            <p className="font-semibold text-slate-200 uppercase tracking-wider text-[10px]">Web Developer</p>
            <p className="font-semibold text-white">Wondimu Aderaw</p>
            <p className="font-mono-tabular">+251 00000001</p>
            <p>
              <a href="mailto:joelwondi24@gmail.com" className="hover:text-white break-all">
                joelwondi24@gmail.com
              </a>
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/10 bg-[#202C46]">
        <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-300 text-center sm:text-left">
          <p>
            {settings.footer?.copyrightText ||
              `© ${new Date().getFullYear()} ${settings.companyName}. All rights reserved.`}
          </p>
          <p className="text-slate-400">
            {settings.brandName} &middot; {settings.tagline}
          </p>
        </div>
      </div>
    </footer>
  );
};
