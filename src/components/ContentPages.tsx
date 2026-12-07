import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  Shield,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react';
import { formatBirr } from '../utils/formatPrice.ts';
import { isAnyAdminRole } from './admin/adminI18n.ts';
import {
  AuthUser,
  BlogPostRecord,
  CompanySettingsRecord,
  FaqEntryRecord,
  OrderRecord,
  PageRoute,
  StaffMemberRecord,
} from '../types.ts';

/* ---------------- BLOG LIST & DETAILS ---------------- */
export const BlogPage: React.FC<{
  posts: BlogPostRecord[];
  onOpenPost: (slug: string) => void;
}> = ({ posts, onOpenPost }) => (
  <section className="py-12 bg-[#F3F5F8] dark:bg-[#0F172A] min-h-[70vh]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#293858] dark:text-white">
          Read all case studies about our product
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Guides, architectural case studies, and material care insights from Seven Sunday Ethiopia.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {posts.map((post) => (
          <article
            key={post.id}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#16223B] overflow-hidden flex flex-col justify-between shadow-xs"
          >
            <div>
              <img src={post.bannerImage} alt={post.title} className="w-full h-48 object-cover" />
              <div className="p-5 space-y-2">
                <span className="text-xs font-mono-tabular text-slate-400">{post.publishedAt}</span>
                <h2 className="font-bold text-lg text-[#293858] dark:text-white">{post.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">{post.summary}</p>
              </div>
            </div>
            <div className="px-5 pb-5">
              <button
                type="button"
                onClick={() => onOpenPost(post.slug)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1178B9] hover:text-[#0D6096]"
              >
                Read More <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  </section>
);

export const BlogDetailsPage: React.FC<{
  post: BlogPostRecord | null;
  onBack: () => void;
}> = ({ post, onBack }) => {
  if (!post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#293858] dark:text-white">Article not found</h1>
        <button type="button" onClick={onBack} className="px-4 py-2 rounded-lg bg-[#1178B9] text-white text-sm">
          Back to Blog
        </button>
      </div>
    );
  }
  return (
    <article className="py-10 bg-white dark:bg-[#0F172A] min-h-[70vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1178B9]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Case Studies
        </button>
        <img
          src={post.bannerImage}
          alt={post.title}
          className="w-full h-72 sm:h-96 object-cover rounded-2xl border border-slate-200 dark:border-slate-800"
        />
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {post.category && (
              <span className="px-2.5 py-0.5 rounded bg-[#1178B9]/10 text-[#1178B9] text-xs font-bold">
                {post.category}
              </span>
            )}
            <span className="text-xs font-mono-tabular text-slate-500">{post.publishedAt}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#293858] dark:text-white leading-tight">
            {post.title}
          </h1>
          <p className="text-base font-medium text-[#1178B9]">{post.summary}</p>
        </div>
        {post.videoUrl && (
          <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black aspect-video">
            {post.videoUrl.includes('youtube.com') || post.videoUrl.includes('vimeo.com') ? (
              <iframe src={post.videoUrl} title={post.title} className="w-full h-full border-0" allowFullScreen />
            ) : (
              <video controls playsInline className="w-full h-full object-cover">
                <source src={post.videoUrl} type="video/mp4" />
              </video>
            )}
          </div>
        )}
        <div className="prose dark:prose-invert max-w-none space-y-4 text-slate-700 dark:text-slate-200 leading-relaxed">
          {post.content.split('\n\n').map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
      </div>
    </article>
  );
};

/* ---------------- ABOUT PAGE ---------------- */
export const AboutPage: React.FC<{
  settings: CompanySettingsRecord;
  staff?: StaffMemberRecord[];
  onNavigate: (page: PageRoute) => void;
}> = ({ settings, staff = [], onNavigate }) => {
  const about = settings.about;
  const visibleStaff = about?.showLeadership ? staff.filter((m) => m.published && !m.isPlaceholder) : [];
  return (
    <section className="py-12 bg-white dark:bg-[#0F172A]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-[#1178B9]">{settings.tagline}</span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#293858] dark:text-white">
              About {settings.companyName}
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {about?.profile ||
                `${settings.brandName} operates as a full-scale manufacturing and trading enterprise serving Ethiopian homes, hospitality groups, acoustic studios, construction contractors, and commercial resellers. Our slogan, "${settings.tagline}", and mission, "${settings.headline}", guide every product line.`}
            </p>
            {about?.history && (
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{about.history}</p>
            )}
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('products')}
                className="px-5 py-2.5 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-sm font-semibold"
              >
                Browse Our 8 Categories
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold text-[#293858] dark:text-white"
              >
                Contact Sales Team
              </button>
            </div>
          </div>
          <div className="lg:col-span-5">
            <img
              src={about?.images?.[0] || settings.heroBannerImage}
              alt={settings.companyName}
              className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg object-cover h-72"
            />
          </div>
        </div>

        {(about?.mission || about?.vision) && (
          <div className="grid md:grid-cols-2 gap-6">
            {about.mission && (
              <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-[#16223B] space-y-2">
                <h2 className="font-bold text-lg text-[#293858] dark:text-white">Our Mission</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{about.mission}</p>
              </div>
            )}
            {about.vision && (
              <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-[#16223B] space-y-2">
                <h2 className="font-bold text-lg text-[#293858] dark:text-white">Our Vision</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{about.vision}</p>
              </div>
            )}
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-6">
          <div className="p-6 rounded-xl bg-[#F3F5F8] dark:bg-[#16223B] space-y-2">
            <Building2 className="w-6 h-6 text-[#1178B9]" />
            <h2 className="font-bold text-lg text-[#293858] dark:text-white">Manufacturing &amp; Trading Scope</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Covering ምንጣፍ, መስገጃ, አልሙኒየም ሺት, ፍራሽ, ሳውንድ ፕሩፍ, የስቲዲዮ ማትሪልያ, ትራስ — Tirase, and ኮንፈርት ብርድልብስ.
            </p>
          </div>
          <div className="p-6 rounded-xl bg-[#F3F5F8] dark:bg-[#16223B] space-y-2">
            <Shield className="w-6 h-6 text-[#1178B9]" />
            <h2 className="font-bold text-lg text-[#293858] dark:text-white">Transparent Quality &amp; Pricing</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Standardized roll and panel dimensions paired with direct ETB catalog rates or personalized commercial quotes.
            </p>
          </div>
          <div className="p-6 rounded-xl bg-[#F3F5F8] dark:bg-[#16223B] space-y-2">
            <Wrench className="w-6 h-6 text-[#1178B9]" />
            <h2 className="font-bold text-lg text-[#293858] dark:text-white">Repair &amp; After-Sales Service</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {settings.supportStatement} Dedicated repair assessments keep residential and studio investments performing.
            </p>
          </div>
        </div>

        {about?.coreValues && about.coreValues.length > 0 && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <h2 className="font-bold text-lg text-[#293858] dark:text-white">Core Values</h2>
            <div className="flex flex-wrap gap-2">
              {about.coreValues.map((val, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1.5 rounded-lg bg-[#1178B9]/10 text-[#1178B9] text-xs font-semibold"
                >
                  {val}
                </span>
              ))}
            </div>
          </div>
        )}

        {visibleStaff.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-[#293858] dark:text-white">Team &amp; Operations</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {visibleStaff.map((member) => (
                <div
                  key={member.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-[#16223B] overflow-hidden p-4 space-y-2"
                >
                  {member.photo && (
                    <img src={member.photo} alt={member.name} className="w-full h-44 object-cover rounded-lg" />
                  )}
                  <h3 className="font-bold text-sm text-[#293858] dark:text-white">{member.name}</h3>
                  <p className="text-xs text-[#1178B9] font-semibold">{member.title}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

/* ---------------- CONTACT, MAP & REPAIR PAGE ---------------- */
export const ContactAndRepairPage: React.FC<{ settings: CompanySettingsRecord }> = ({ settings }) => {
  const [formType, setFormType] = useState<'contact' | 'repair'>('contact');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: formType,
          name,
          email,
          phone,
          subject: subject || (formType === 'repair' ? 'Repair Service Request' : 'General Inquiry'),
          message,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not submit inquiry.');
      } else {
        setFeedback('Your request has been logged. Our support team will contact you shortly.');
        setName('');
        setEmail('');
        setPhone('');
        setSubject('');
        setMessage('');
      }
    } catch {
      setErrorMsg('Network error submitting form.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-10 sm:py-12 bg-[#F3F5F8] dark:bg-[#0F172A]">
      <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <div className="lg:col-span-5 min-w-0 space-y-6">
          <div className="rounded-2xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h1 className="text-2xl font-bold text-[#293858] dark:text-white">Contact & Location</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">{settings.supportStatement}</p>

            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#1178B9] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#293858] dark:text-white">Physical Location</p>
                  <p className="text-slate-600 dark:text-slate-300">{settings.addressText}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-[#1178B9] shrink-0" />
                <a href={`tel:${settings.phone.replace(/[^+0-9]/g, '')}`} className="font-mono-tabular font-semibold">
                  {settings.phone}
                </a>
              </div>
              <div className="flex items-center gap-3">
                <MessageCircle className="w-5 h-5 text-[#1178B9] shrink-0" />
                <a
                  href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono-tabular font-semibold"
                >
                  WhatsApp: {settings.whatsapp}
                </a>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-[#1178B9] shrink-0" />
                <a href={`mailto:${settings.email}`} className="font-semibold">
                  {settings.email}
                </a>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-base text-[#293858] dark:text-white">Company Location Map</h2>
              {settings.mapLat && settings.mapLng && (
                <span className="text-[11px] font-mono-tabular text-slate-500">
                  {settings.mapLat}, {settings.mapLng}
                </span>
              )}
            </div>
            {settings.mapEmbedUrl && settings.mapEmbedUrl.startsWith('https://www.google.com/maps/embed') ? (
              <div className="space-y-3">
                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-[#F3F5F8] dark:bg-[#0F172A]">
                  <iframe
                    src={settings.mapEmbedUrl}
                    title="Seven Sunday Ethiopia Company Location Map"
                    className="w-full h-64 sm:h-80 border-0"
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
                {settings.mapLat && settings.mapLng && (
                  <a
                    href={`https://www.google.com/maps?q=${encodeURIComponent(settings.mapLat)},${encodeURIComponent(settings.mapLng)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center px-4 min-h-[40px] rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-semibold"
                  >
                    Open in Google Maps
                  </a>
                )}
              </div>
            ) : settings.mapLat && settings.mapLng ? (
              <div className="space-y-2">
                <p className="text-xs font-mono-tabular text-slate-500">
                  GPS: {settings.mapLat}, {settings.mapLng}
                </p>
                <a
                  href={`https://www.google.com/maps?q=${encodeURIComponent(settings.mapLat)},${encodeURIComponent(settings.mapLng)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center px-4 min-h-[40px] rounded-lg bg-[#1178B9] text-white text-xs font-semibold"
                >
                  Open Interactive Directions Map
                </a>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-[#F3F5F8] dark:bg-[#0F172A] text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <p className="font-semibold text-[#293858] dark:text-white">Map Coordinates Pending Admin Setup</p>
                <p>{settings.mapEmbedNote}</p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 min-w-0 rounded-2xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 p-4 sm:p-8 space-y-5">
          <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-700 pb-4">
            <button
              type="button"
              onClick={() => setFormType('contact')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold ${
                formType === 'contact'
                  ? 'bg-[#1178B9] text-white'
                  : 'bg-[#F3F5F8] dark:bg-slate-800 text-[#293858] dark:text-white'
              }`}
            >
              General & Wholesale Inquiry
            </button>
            <button
              type="button"
              onClick={() => setFormType('repair')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold ${
                formType === 'repair'
                  ? 'bg-[#1178B9] text-white'
                  : 'bg-[#F3F5F8] dark:bg-slate-800 text-[#293858] dark:text-white'
              }`}
            >
              {settings.repairBannerTitle} ({settings.repairBannerPromo})
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Subject</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={formType === 'repair' ? 'Carpet or Mattress Repair Request' : 'Product or Order Question'}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Message / Details *</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  formType === 'repair'
                    ? 'Describe the item condition, approximate dimensions, and preferred service date...'
                    : 'Tell us how Seven Sunday Ethiopia can help your home or business...'
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
              />
            </div>

            {errorMsg && <p className="text-xs text-rose-600">{errorMsg}</p>}
            {feedback && (
              <p className="text-xs text-emerald-600 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                {feedback}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-lg bg-[#1178B9] hover:bg-[#0D6096] disabled:opacity-60 text-white font-semibold text-sm"
            >
              {loading ? 'Sending...' : formType === 'repair' ? 'Submit Repair Inquiry' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};

/* ---------------- FAQ PAGE (10 ACCORDIONS) ---------------- */
export const FaqPage: React.FC<{ faqs: FaqEntryRecord[] }> = ({ faqs }) => {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id || null);

  return (
    <section className="py-12 bg-white dark:bg-[#0F172A] min-h-[70vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-[#293858] dark:text-white">Frequently Asked Questions</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Clear answers about Seven Sunday Ethiopia sizing, ETB pricing, orders, delivery, and repairs.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq) => {
            const expanded = openId === faq.id;
            return (
              <div
                key={faq.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F3F5F8] dark:bg-[#16223B] overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenId(expanded ? null : faq.id)}
                  className="w-full px-4 sm:px-5 py-4 min-h-[48px] flex items-center justify-between gap-4 text-left font-bold text-sm sm:text-base text-[#293858] dark:text-white"
                >
                  <span>{faq.question}</span>
                  <ChevronDown className={`w-5 h-5 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                </button>
                {expanded && (
                  <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200/70 dark:border-slate-700/70 pt-3">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/* ---------------- HELP CENTER & CHATBOT WIDGET ---------------- */
export const HelpCenterPage: React.FC<{
  settings: CompanySettingsRecord;
  faqs: FaqEntryRecord[];
  onNavigate: (page: PageRoute) => void;
}> = ({ settings, faqs, onNavigate }) => (
  <section className="py-12 bg-[#F3F5F8] dark:bg-[#0F172A] min-h-[70vh]">
    <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
      <div className="rounded-2xl bg-[#293858] text-white p-8 space-y-3">
        <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5">
          <HelpCircle className="w-7 h-7 text-[#7CC4F2]" />
          Seven Sunday Help Center
        </h1>
        <p className="text-sm sm:text-base text-slate-200 max-w-2xl">
          {settings.supportStatement} Find ordering guides, sizing clarifications, repair booking instructions, or chat with our assistant below.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        <button
          type="button"
          onClick={() => onNavigate('order')}
          className="text-left p-6 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 space-y-2 hover:border-[#1178B9]"
        >
          <h2 className="font-bold text-base text-[#293858] dark:text-white">How to Place & Track an Order</h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Select any item, specify size & quantity, and track your server-generated Reference ID.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('contact')}
          className="text-left p-6 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 space-y-2 hover:border-[#1178B9]"
        >
          <h2 className="font-bold text-base text-[#293858] dark:text-white">Direct Sales & Contact for Price</h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Reach us on {settings.phone}, WhatsApp {settings.whatsapp}, or {settings.email} for Tirase & Konferete quotes.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('faq')}
          className="text-left p-6 rounded-xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 space-y-2 hover:border-[#1178B9]"
        >
          <h2 className="font-bold text-base text-[#293858] dark:text-white">Read All 10 FAQs</h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Browse answers on sizing, studio material coverage, repair scheduling, and wholesale terms.
          </p>
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="font-bold text-lg text-[#293858] dark:text-white">Quick Answers</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {faqs.slice(0, 6).map((f) => (
            <div key={f.id} className="p-4 rounded-xl bg-[#F3F5F8] dark:bg-[#0F172A] space-y-1">
              <p className="font-bold text-sm text-[#293858] dark:text-white">{f.question}</p>
              <p className="text-xs text-slate-600 dark:text-slate-300">{f.answer}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  </section>
);

export const ChatbotWidget: React.FC<{ brandName: string }> = ({ brandName }) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: 'bot' | 'user'; text: string }>>([
    {
      role: 'bot',
      text: `Welcome to ${brandName} Support. Ask about product categories, sizes, ETB prices, or how to submit an order.`,
    },
  ]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = input.trim();
    if (!msg || busy) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: msg }]);
    setBusy(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg }),
      });
      const data = await res.json().catch(() => ({}));
      setMessages((prev) => [
        ...prev,
        { role: 'bot', text: data.reply || 'Please contact our support team for assistance.' },
      ]);
    } catch {
      setMessages((prev) => [...prev, { role: 'bot', text: 'Connection error. Please try again.' }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={
        open
          ? 'fixed bottom-3 left-3 right-3 sm:left-auto sm:bottom-5 sm:right-5 sm:w-96 z-50'
          : 'fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-40'
      }
    >
      {open ? (
        <div className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16223B] shadow-2xl overflow-hidden flex flex-col max-h-[min(76dvh,460px)]">
          <div className="px-4 py-3 bg-[#293858] text-white flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold">
              <MessageSquare className="w-4 h-4 text-[#7CC4F2]" />
              <span>Help Assistant</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Chat"
              className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`p-2.5 rounded-xl max-w-[85%] leading-relaxed break-words ${
                  m.role === 'user'
                    ? 'ml-auto bg-[#1178B9] text-white'
                    : 'bg-[#F3F5F8] dark:bg-[#0F172A] text-[#293858] dark:text-slate-100'
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>
          <form onSubmit={sendMessage} className="p-2.5 border-t border-slate-200 dark:border-slate-700 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about carpets, mattresses, prices..."
              aria-label="Help Assistant message input"
              className="flex-1 min-w-0 px-3 py-2 min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              aria-label="Send chat message"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-full bg-[#1178B9] hover:bg-[#0D6096] text-white text-xs font-bold shadow-lg"
        >
          <MessageSquare className="w-4 h-4" />
          Help Chat
        </button>
      )}
    </div>
  );
};

/* ---------------- LEGAL PAGES & COOKIE CONSENT ---------------- */
export const LegalPolicyPage: React.FC<{
  kind: 'terms' | 'privacy' | 'cookies';
  settings: CompanySettingsRecord;
}> = ({ kind, settings }) => {
  const title =
    kind === 'terms' ? 'Terms & Conditions' : kind === 'privacy' ? 'Privacy Policy' : 'Cookie Policy';
  const body =
    kind === 'terms'
      ? settings.policies.terms
      : kind === 'privacy'
        ? settings.policies.privacy
        : settings.policies.cookies;

  return (
    <section className="py-12 bg-white dark:bg-[#0F172A] min-h-[65vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-4">
        <span className="inline-block px-3 py-1 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 text-xs font-semibold">
          Draft Corporate Document — Editable in Admin Settings
        </span>
        <h1 className="text-3xl font-bold text-[#293858] dark:text-white">{title}</h1>
        <p className="text-xs text-slate-500">Issued by {settings.companyName}</p>
        <div className="p-6 rounded-2xl bg-[#F3F5F8] dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
          {body}
        </div>
      </div>
    </section>
  );
};

export const CookieConsentBar: React.FC<{ onViewPolicy: () => void }> = ({ onViewPolicy }) => {
  const [visible, setVisible] = useState(() => !localStorage.getItem('ss_cookie_consent'));
  if (!visible) return null;

  return (
    <div className="fixed bottom-16 sm:bottom-5 left-3 right-3 sm:right-auto sm:left-5 sm:max-w-md z-40 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#16223B] shadow-xl p-3.5 sm:p-4 space-y-3 text-xs">
      <p className="text-[#293858] dark:text-slate-200 leading-relaxed">
        Seven Sunday Ethiopia uses essential cookies for session security and saved basket preferences.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            localStorage.setItem('ss_cookie_consent', 'accepted');
            setVisible(false);
          }}
          className="px-3.5 min-h-[38px] rounded-lg bg-[#1178B9] text-white font-semibold"
        >
          Accept Essential Cookies
        </button>
        <button
          type="button"
          onClick={onViewPolicy}
          className="px-3 min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 text-[#293858] dark:text-slate-200"
        >
          Cookie Policy
        </button>
      </div>
    </div>
  );
};

/* ---------------- AUTHENTICATION & CUSTOMER ACCOUNT PAGE ---------------- */
export const AuthAccountPage: React.FC<{
  user: AuthUser | null;
  onAuthChange: (user: AuthUser | null) => void;
  onNavigate: (page: PageRoute) => void;
}> = ({ user, onAuthChange, onNavigate }) => {
  const [tab, setTab] = useState<'login' | 'register' | 'forgot'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [resetStep, setResetStep] = useState<'request' | 'verify'>('request');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  React.useEffect(() => {
    if (!user) return;
    fetch('/api/orders/mine')
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => setMyOrders(d.orders || []))
      .catch(() => setMyOrders([]));
  }, [user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.error || 'Sign in failed.');
    } else if (data.requires2fa) {
      onNavigate('admin');
    } else {
      onAuthChange(data.user);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, email, phone, password, confirmPassword, termsAccepted }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErrorMsg(data.error || 'Registration failed.');
    } else {
      onAuthChange(data.user);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (resetStep === 'request') {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      setFeedback(data.message || 'Verification code issued.');
      setResetStep('verify');
    } else {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token: resetToken, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'Password reset failed.');
      } else {
        setFeedback(data.message);
        setTab('login');
      }
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    onAuthChange(null);
  };

  if (user) {
    return (
      <section className="py-12 bg-[#F3F5F8] dark:bg-[#0F172A] min-h-[70vh]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="rounded-2xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#293858] dark:text-white">{user.fullName}</h1>
              <p className="text-sm text-slate-500">
                {user.email} &middot; {user.phone} &middot; Role:{' '}
                <span className="font-semibold uppercase text-[#1178B9]">{user.role}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              {isAnyAdminRole(user.role) && (
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="px-4 py-2 rounded-lg bg-[#1178B9] text-white text-xs font-semibold"
                >
                  Open Admin Panel
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold shrink-0"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4">
            <h2 className="font-bold text-lg text-[#293858] dark:text-white">Your Order History</h2>
            {myOrders.length === 0 ? (
              <p className="text-sm text-slate-500">You have not submitted any orders under this account yet.</p>
            ) : (
              <div className="space-y-3">
                {myOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-4 rounded-xl bg-[#F3F5F8] dark:bg-[#0F172A] flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-bold font-mono-tabular text-[#293858] dark:text-white break-words">
                        {ord.orderReference}
                      </p>
                      <p className="text-xs text-slate-500 break-words">
                        {ord.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                      </p>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <span className="inline-block px-2.5 py-0.5 rounded bg-[#1178B9]/15 text-[#1178B9] text-xs font-bold">
                        {ord.status}
                      </span>
                      <p className="text-xs font-mono-tabular tabular-nums mt-1">
                        {ord.subtotalEtb !== null ? formatBirr(ord.subtotalEtb) : 'Contact for Price'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-8 sm:py-12 bg-[#F3F5F8] dark:bg-[#0F172A] min-h-[70vh]">
      <div className="max-w-md mx-auto px-3 sm:px-4">
        <div className="rounded-2xl bg-white dark:bg-[#16223B] border border-slate-200 dark:border-slate-800 p-5 sm:p-8 space-y-6 shadow-sm">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F3F5F8] dark:bg-[#0F172A] text-xs font-semibold">
            <button
              type="button"
              onClick={() => setTab('login')}
              className={`py-2 min-h-[40px] rounded-lg ${tab === 'login' ? 'bg-[#1178B9] text-white' : ''}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setTab('register')}
              className={`py-2 min-h-[40px] rounded-lg ${tab === 'register' ? 'bg-[#1178B9] text-white' : ''}`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => setTab('forgot')}
              className={`py-2 min-h-[40px] rounded-lg ${tab === 'forgot' ? 'bg-[#1178B9] text-white' : ''}`}
            >
              Reset
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}
          {feedback && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-xs text-emerald-700 dark:text-emerald-300">
              {feedback}
            </div>
          )}

          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <h1 className="text-xl font-bold text-[#293858] dark:text-white flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#1178B9]" /> Account Sign In
              </h1>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
              />
              <button
                type="submit"
                className="w-full py-3 min-h-[46px] rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-sm font-semibold"
              >
                Sign In
              </button>
            </form>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <h1 className="text-xl font-bold text-[#293858] dark:text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-[#1178B9]" /> Create Account
              </h1>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone (e.g. +251-933-77-77-71)"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
              />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 8 characters)"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
              />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm Password"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
              />
              <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  required
                  className="mt-0.5"
                />
                <span>I accept the Seven Sunday Ethiopia Terms & Privacy Policy.</span>
              </label>
              <button
                type="submit"
                className="w-full py-3 min-h-[46px] rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-sm font-semibold"
              >
                Create Account
              </button>
            </form>
          )}

          {tab === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <h1 className="text-xl font-bold text-[#293858] dark:text-white">Reset Password</h1>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Registered Email"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
              />
              {resetStep === 'verify' && (
                <>
                  <input
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="6-digit Reset Code"
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm font-mono-tabular"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New Password (8+ chars)"
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-sm"
                  />
                </>
              )}
              <button
                type="submit"
                className="w-full py-3 min-h-[46px] rounded-lg bg-[#1178B9] hover:bg-[#0D6096] text-white text-sm font-semibold"
              >
                {resetStep === 'request' ? 'Send Reset Code' : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
